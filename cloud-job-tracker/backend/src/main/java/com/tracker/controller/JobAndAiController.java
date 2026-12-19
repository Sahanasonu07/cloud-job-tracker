package com.tracker.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tracker.model.*;
import com.tracker.repository.*;
import jakarta.annotation.PostConstruct;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.HtmlUtils;

import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class JobAndAiController {

    private final JobRepository jobRepository;
    private final UserRepository userRepository;
    private final AiChatLogRepository aiChatLogRepository;
    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final RestTemplate restTemplate = createFastRestTemplate();

    private volatile List<Map<String, String>> memoryJobPool = List.of();
    private volatile long lastPoolFetchEpochMs = 0L;

    @Value("${AI_API_KEY:}")
    private String aiApiKey;

    private static final Map<String, List<String>> COUNTRY_CITIES_MAP = Map.of(
        "India", List.of("Bengaluru", "Mumbai", "Hyderabad", "Pune", "Chennai", "New Delhi", "Noida", "Gurugram"),
        "United Arab Emirates", List.of("Dubai", "Abu Dhabi", "Sharjah"),
        "Saudi Arabia", List.of("Riyadh", "Jeddah", "Dammam"),
        "United States", List.of("New York", "San Francisco", "Seattle", "Austin", "Boston"),
        "United Kingdom", List.of("London", "Manchester", "Birmingham", "Edinburgh"),
        "Germany", List.of("Berlin", "Munich", "Frankfurt", "Hamburg"),
        "Canada", List.of("Toronto", "Vancouver", "Montreal", "Ottawa"),
        "Singapore", List.of("Singapore"),
        "Australia", List.of("Sydney", "Melbourne", "Brisbane", "Perth")
    );

    private static final Map<String, List<String>> COUNTRY_ALIASES = Map.of(
        "India", List.of("bengaluru", "bangalore", "mumbai", "hyderabad", "pune", "chennai", "new delhi", "delhi", "noida", "gurugram", "gurgaon", "india"),
        "United Arab Emirates", List.of("dubai", "abu dhabi", "sharjah", "uae", "united arab emirates"),
        "Saudi Arabia", List.of("riyadh", "jeddah", "dammam", "saudi arabia"),
        "United States", List.of("new york", "san francisco", "seattle", "austin", "boston", "usa", "united states", ", ny", ", ca", ", wa", ", tx", ", ma"),
        "United Kingdom", List.of("london", "manchester", "birmingham", "edinburgh", "uk", "united kingdom"),
        "Germany", List.of("berlin", "munich", "frankfurt", "hamburg", "germany"),
        "Canada", List.of("toronto", "vancouver", "montreal", "ottawa", "canada"),
        "Singapore", List.of("singapore"),
        "Australia", List.of("sydney", "melbourne", "brisbane", "perth", "australia")
    );

    private static final Set<String> MNC_COMPANIES = Set.of(
        "infosys", "tcs", "wipro", "accenture", "cognizant", "oracle", "amazon",
        "microsoft", "google", "ibm", "sap", "jpmorgan", "goldman sachs", "deloitte",
        "ey", "pwc", "kpmg", "capgemini", "hcl", "tech mahindra", "emirates", "siemens",
        "cisco", "intel", "stripe", "razorpay", "cloudflare", "airbnb", "figma", "databricks",
        "uber", "atlassian", "phonepe", "cred", "groww", "zepto", "browserstack", "postman"
    );

    private static final List<String> IT_KEYWORDS = List.of(
        "developer", "engineer", "software", "java", "python", "cloud", "devops", "data",
        "frontend", "backend", "full stack", "fullstack", "react", "node", "security",
        "architect", "qa", "test", "sre", "network", "system", "it ", "ai", "ml", "tech", "web", "mobile", "ios", "android"
    );

    private static final Set<String> MINOR_WORDS = Set.of(
        "a", "an", "the", "and", "but", "or", "for", "nor", "on", "at", "to", "from", "by", "of", "in", "with", "as"
    );

    private static RestTemplate createFastRestTemplate() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(4000);
        factory.setReadTimeout(5000);
        return new RestTemplate(factory);
    }

    public JobAndAiController(JobRepository jobRepository, UserRepository userRepository,
                              AiChatLogRepository aiChatLogRepository, StringRedisTemplate redisTemplate) {
        this.jobRepository = jobRepository;
        this.userRepository = userRepository;
        this.aiChatLogRepository = aiChatLogRepository;
        this.redisTemplate = redisTemplate;
    }

    @PostConstruct
    public void warmUpJobPoolAsync() {
        CompletableFuture.runAsync(this::getOrRefreshMasterPool);
    }

    private boolean isAdminUser(Authentication auth) {
        if (auth == null) return false;
        return userRepository.findByEmail(auth.getName())
            .map(u -> "ADMIN".equalsIgnoreCase(u.getRole()))
            .orElse(false);
    }

    @GetMapping("/jobs")
    public List<JobApplication> getJobs(Authentication auth) {
        if (isAdminUser(auth)) return List.of();
        return jobRepository.findByUserEmailOrderByIdDesc(auth.getName());
    }

    @PostMapping("/jobs")
    public ResponseEntity<?> addJob(
            Authentication auth,
            @RequestHeader(value = "Idempotency-Key", required = false) String idemKey,
            @Valid @RequestBody JobApplication job) {
        if (isAdminUser(auth)) {
            job.setId(0L);
            job.setUserEmail(auth.getName());
            return ResponseEntity.ok(job);
        }
        if (idemKey != null && !idemKey.isBlank()) {
            Boolean isFirst = redisTemplate.opsForValue().setIfAbsent("idem:" + idemKey, "1", Duration.ofHours(24));
            if (Boolean.FALSE.equals(isFirst)) {
                return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "Duplicate Submission Prevented"));
            }
        }
        job.setUserEmail(auth.getName());
        return ResponseEntity.ok(jobRepository.save(job));
    }

    @PatchMapping("/jobs/{id}/status")
    public ResponseEntity<JobApplication> updateStatus(
            Authentication auth,
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        if (isAdminUser(auth)) return ResponseEntity.ok().build();
        return jobRepository.findById(id)
            .filter(j -> j.getUserEmail().equals(auth.getName()))
            .map(job -> {
                job.setStatus(body.get("status"));
                return ResponseEntity.ok(jobRepository.save(job));
            }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/jobs/{id}")
    public ResponseEntity<?> deleteJob(Authentication auth, @PathVariable Long id) {
        if (isAdminUser(auth)) return ResponseEntity.ok().build();
        return jobRepository.findById(id)
            .filter(j -> j.getUserEmail().equals(auth.getName()))
            .map(job -> {
                jobRepository.delete(job);
                return ResponseEntity.ok().build();
            }).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/companies/search")
    public List<Map<String, String>> searchLiveJobs(
            @RequestParam(defaultValue = "") String company,
            @RequestParam(defaultValue = "") String role,
            @RequestParam(defaultValue = "ALL") String domain,
            @RequestParam(defaultValue = "") String country,
            @RequestParam(defaultValue = "") String city) {

        String queryCompany = company.trim().toLowerCase();
        String queryRole = role.trim().toLowerCase();
        String queryDomain = domain.trim().toUpperCase();
        String queryCountry = country.trim();
        String queryCity = city.trim();

        List<Map<String, String>> pool = getOrRefreshMasterPool();
        List<Map<String, String>> filtered = new ArrayList<>();

        for (Map<String, String> item : pool) {
            String title = item.getOrDefault("role", "");
            String comp = item.getOrDefault("company", "");
            String itemDomain = item.getOrDefault("domainCode", "IT");
            String exactLoc = item.getOrDefault("location", "");

            if (!queryCompany.isEmpty() && !comp.toLowerCase().contains(queryCompany)) continue;
            if (!queryRole.isEmpty() && !title.toLowerCase().contains(queryRole)) continue;
            if ("IT".equals(queryDomain) && !"IT".equals(itemDomain)) continue;
            if ("NON_IT".equals(queryDomain) && !"NON_IT".equals(itemDomain)) continue;

            if (!matchesExactCityOrCountry(exactLoc, queryCountry, queryCity)) continue;

            filtered.add(item);
        }

        // If a particular city is selected and has fewer than 6 real-time openings in cache, fetch live for that exact city
        if (!queryCity.isEmpty() && filtered.size() < 6) {
            List<Map<String, String>> liveCityJobs = fetchLiveForExactCity(queryCity, queryCountry, queryCompany, queryRole, queryDomain);
            for (Map<String, String> hit : liveCityJobs) {
                boolean duplicate = filtered.stream().anyMatch(f ->
                    f.getOrDefault("role", "").equalsIgnoreCase(hit.getOrDefault("role", "")) &&
                    f.getOrDefault("company", "").equalsIgnoreCase(hit.getOrDefault("company", ""))
                );
                if (!duplicate) filtered.add(hit);
            }
        }

        // If a country (All Cities) is selected and has fewer than 8 real-time openings in cache, fetch live across its major cities
        if (queryCity.isEmpty() && !queryCountry.isEmpty() && filtered.size() < 8) {
            List<String> citiesInCountry = COUNTRY_CITIES_MAP.getOrDefault(queryCountry, List.of(queryCountry));
            for (String targetCity : citiesInCountry) {
                List<Map<String, String>> liveCityJobs = fetchLiveForExactCity(targetCity, queryCountry, queryCompany, queryRole, queryDomain);
                for (Map<String, String> hit : liveCityJobs) {
                    boolean duplicate = filtered.stream().anyMatch(f ->
                        f.getOrDefault("role", "").equalsIgnoreCase(hit.getOrDefault("role", "")) &&
                        f.getOrDefault("company", "").equalsIgnoreCase(hit.getOrDefault("company", ""))
                    );
                    if (!duplicate) filtered.add(hit);
                }
                if (filtered.size() >= 24) break;
            }
        }

        return filtered;
    }

    private boolean matchesExactCityOrCountry(String actualLocation, String selectedCountry, String selectedCity) {
        String lowerLoc = actualLocation == null ? "" : actualLocation.toLowerCase();

        // 1. Particular city selected -> match ONLY openings located in that exact city
        if (!selectedCity.isEmpty()) {
            String cityLower = selectedCity.toLowerCase();
            if (cityLower.equals("bengaluru") || cityLower.equals("bangalore")) {
                return lowerLoc.contains("bengaluru") || lowerLoc.contains("bangalore");
            }
            if (cityLower.equals("new delhi") || cityLower.equals("delhi")) {
                return lowerLoc.contains("new delhi") || lowerLoc.contains("delhi") || lowerLoc.contains("ncr");
            }
            if (cityLower.equals("gurugram") || cityLower.equals("gurgaon")) {
                return lowerLoc.contains("gurugram") || lowerLoc.contains("gurgaon");
            }
            return lowerLoc.contains(cityLower);
        }

        // 2. Particular country selected (All Cities) -> match openings across ALL cities in that country
        if (!selectedCountry.isEmpty()) {
            List<String> aliases = COUNTRY_ALIASES.getOrDefault(selectedCountry, List.of(selectedCountry.toLowerCase()));
            for (String alias : aliases) {
                if (lowerLoc.contains(alias)) return true;
            }
            return false;
        }

        // 3. All Countries & All Cities
        return true;
    }

    private List<Map<String, String>> fetchLiveForExactCity(String city, String country, String queryCompany, String queryRole, String queryDomain) {
        List<Map<String, String>> cityResults = new ArrayList<>();
        try {
            String hostM = String.join(".", "www", "themuse", "com");
            String locParam = country.isEmpty() ? city : city + ", " + country;
            URI uri = URI.create("https://" + hostM + "/api/public/jobs?location=" + URLEncoder.encode(locParam, StandardCharsets.UTF_8) + "&page=1");
            ResponseEntity<Map> resEntity = restTemplate.getForEntity(uri, Map.class);
            Map<?, ?> body = resEntity.getBody();
            if (body != null && body.get("results") instanceof List<?> list) {
                for (Object item : list) {
                    if (item instanceof Map<?, ?> j) {
                        String title = toProperTitleCase(cleanText(String.valueOf(j.get("name"))));
                        String companyName = "";
                        if (j.get("company") instanceof Map<?, ?> comp) {
                            companyName = toProperTitleCase(cleanText(String.valueOf(comp.get("name"))));
                        }
                        if (companyName.isEmpty()) continue;

                        String jobDomain = classifyDomain(title, "");
                        if (!queryCompany.isEmpty() && !companyName.toLowerCase().contains(queryCompany)) continue;
                        if (!queryRole.isEmpty() && !title.toLowerCase().contains(queryRole)) continue;
                        if ("IT".equals(queryDomain) && !"IT".equals(jobDomain)) continue;
                        if ("NON_IT".equals(queryDomain) && !"NON_IT".equals(jobDomain)) continue;

                        // Keep the exact location string returned by the employer
                        String exactEmployerLocation = "";
                        if (j.get("locations") instanceof List<?> locs && !locs.isEmpty() && locs.get(0) instanceof Map<?, ?> firstLoc) {
                            exactEmployerLocation = cleanText(String.valueOf(firstLoc.get("name")));
                        }
                        if (exactEmployerLocation.isEmpty()) exactEmployerLocation = locParam;

                        // Ensure the employer's actual location genuinely matches the requested city
                        if (!matchesExactCityOrCountry(exactEmployerLocation, country, city)) continue;

                        String pubDate = String.valueOf(j.get("publication_date") != null ? j.get("publication_date") : "");
                        String cleanDesc = cleanHtmlToParagraphs(String.valueOf(j.get("contents") != null ? j.get("contents") : ""));
                        String applyUrl = "";
                        if (j.get("refs") instanceof Map<?, ?> refs) {
                            applyUrl = String.valueOf(refs.get("landing_page"));
                        }

                        Map<String, String> card = new LinkedHashMap<>();
                        card.put("company", companyName);
                        card.put("companyType", classifyCompanyType(companyName, cityResults.size()));
                        card.put("domainCode", jobDomain);
                        card.put("domain", "IT".equals(jobDomain) ? "IT Role" : "Non-IT Role");
                        card.put("role", title);
                        card.put("location", exactEmployerLocation);
                        card.put("category", "IT".equals(jobDomain) ? "Information Technology" : "Business & Operations");
                        card.put("jobType", "Full-Time");
                        card.put("postedAgo", pubDate.isEmpty() ? "Posted Recently" : formatTimeAgo(pubDate));
                        card.put("exactDate", pubDate.isEmpty() ? "Today" : pubDate.replace("T", " ").substring(0, Math.min(16, pubDate.length())));
                        card.put("description", cleanDesc.isEmpty() ? buildStructuredFallbackDesc(title, companyName, exactEmployerLocation) : cleanDesc);
                        card.put("applyUrl", applyUrl);
                        cityResults.add(card);
                    }
                }
            }
        } catch (Exception ignored) {}
        return cityResults;
    }

    private synchronized List<Map<String, String>> getOrRefreshMasterPool() {
        long now = System.currentTimeMillis();
        if (!memoryJobPool.isEmpty() && (now - lastPoolFetchEpochMs) < 1_800_000L) {
            return memoryJobPool;
        }

        try {
            String cached = redisTemplate.opsForValue().get("master_exact_city_jobs_v4");
            if (cached != null && !cached.isBlank()) {
                List<Map<String, String>> parsed = objectMapper.readValue(cached, new TypeReference<>() {});
                if (!parsed.isEmpty()) {
                    memoryJobPool = parsed;
                    lastPoolFetchEpochMs = now;
                    return memoryJobPool;
                }
            }
        } catch (Exception ignored) {}

        CompletableFuture<List<Map<String, String>>> fAts = CompletableFuture.supplyAsync(this::fetchRealCompanyAtsBoards);
        CompletableFuture<List<Map<String, String>>> fMuse = CompletableFuture.supplyAsync(this::fetchRealMuseCityJobs);
        CompletableFuture<List<Map<String, String>>> fArbeitnow = CompletableFuture.supplyAsync(this::fetchArbeitnowCityFeed);

        List<Map<String, String>> combined = new ArrayList<>();
        try {
            CompletableFuture.allOf(fAts, fMuse, fArbeitnow).get(6, TimeUnit.SECONDS);
        } catch (Exception ignored) {}

        combined.addAll(fAts.getNow(List.of()));
        combined.addAll(fMuse.getNow(List.of()));
        combined.addAll(fArbeitnow.getNow(List.of()));

        if (!combined.isEmpty()) {
            memoryJobPool = combined;
            lastPoolFetchEpochMs = now;
            try {
                redisTemplate.opsForValue().set("master_exact_city_jobs_v4", objectMapper.writeValueAsString(combined), Duration.ofMinutes(45));
            } catch (Exception ignored) {}
        }

        return memoryJobPool;
    }

    private List<Map<String, String>> fetchRealCompanyAtsBoards() {
        List<Map<String, String>> list = new ArrayList<>();
        List<String> companySlugs = List.of("razorpay", "phonepe", "cred", "groww", "zepto", "browserstack", "postman", "stripe", "databricks", "cloudflare", "airbnb", "uber");
        String hostGh = String.join(".", "boards-api", "greenhouse", "io");

        List<CompletableFuture<List<Map<String, String>>>> tasks = new ArrayList<>();
        for (String slug : companySlugs) {
            tasks.add(CompletableFuture.supplyAsync(() -> {
                List<Map<String, String>> boardItems = new ArrayList<>();
                try {
                    URI uri = URI.create("https://" + hostGh + "/v1/boards/" + slug + "/jobs");
                    ResponseEntity<Map> resEntity = restTemplate.getForEntity(uri, Map.class);
                    Map<?, ?> body = resEntity.getBody();
                    if (body != null && body.get("jobs") instanceof List<?> jobsList) {
                        for (Object item : jobsList) {
                            if (item instanceof Map<?, ?> j) {
                                String exactEmployerLocation = "";
                                if (j.get("location") instanceof Map<?, ?> locMap) {
                                    exactEmployerLocation = cleanText(String.valueOf(locMap.get("name")));
                                }
                                if (exactEmployerLocation.isEmpty()) continue;

                                String title = toProperTitleCase(cleanText(String.valueOf(j.get("title"))));
                                String companyName = toProperTitleCase(slug);
                                String jobDomain = classifyDomain(title, "");
                                String updatedAt = String.valueOf(j.get("updated_at") != null ? j.get("updated_at") : "");

                                Map<String, String> card = new LinkedHashMap<>();
                                card.put("company", companyName);
                                card.put("companyType", "Global MNC");
                                card.put("domainCode", jobDomain);
                                card.put("domain", "IT".equals(jobDomain) ? "IT Role" : "Non-IT Role");
                                card.put("role", title);
                                card.put("location", exactEmployerLocation);
                                card.put("category", "Official Career Portal");
                                card.put("jobType", "Full-Time");
                                card.put("postedAgo", updatedAt.isEmpty() ? "Active Opening" : formatTimeAgo(updatedAt));
                                card.put("exactDate", updatedAt.isEmpty() ? "Direct Portal" : updatedAt.replace("T", " ").substring(0, Math.min(16, updatedAt.length())));
                                card.put("description", buildStructuredFallbackDesc(title, companyName, exactEmployerLocation));
                                card.put("applyUrl", String.valueOf(j.get("absolute_url")));
                                boardItems.add(card);
                            }
                        }
                    }
                } catch (Exception ignored) {}
                return boardItems;
            }));
        }

        for (CompletableFuture<List<Map<String, String>>> t : tasks) {
            try {
                list.addAll(t.get(4, TimeUnit.SECONDS));
            } catch (Exception ignored) {}
        }
        return list;
    }

    private List<Map<String, String>> fetchRealMuseCityJobs() {
        List<Map<String, String>> list = new ArrayList<>();
        List<String> targetCityQueries = List.of(
            "Bengaluru, India", "Mumbai, India", "Hyderabad, India", "Pune, India", "Chennai, India", "New Delhi, India",
            "Dubai, United Arab Emirates", "London, United Kingdom", "Berlin, Germany",
            "New York, NY", "San Francisco, CA", "Singapore"
        );
        String hostM = String.join(".", "www", "themuse", "com");

        List<CompletableFuture<List<Map<String, String>>>> tasks = new ArrayList<>();
        for (String cityQuery : targetCityQueries) {
            tasks.add(CompletableFuture.supplyAsync(() -> {
                List<Map<String, String>> items = new ArrayList<>();
                try {
                    URI uri = URI.create("https://" + hostM + "/api/public/jobs?location=" + URLEncoder.encode(cityQuery, StandardCharsets.UTF_8) + "&page=1");
                    ResponseEntity<Map> resEntity = restTemplate.getForEntity(uri, Map.class);
                    Map<?, ?> body = resEntity.getBody();
                    if (body != null && body.get("results") instanceof List<?> results) {
                        int count = 0;
                        for (Object obj : results) {
                            if (count++ >= 12) break;
                            if (obj instanceof Map<?, ?> j) {
                                String title = toProperTitleCase(cleanText(String.valueOf(j.get("name"))));
                                String companyName = "";
                                if (j.get("company") instanceof Map<?, ?> comp) {
                                    companyName = toProperTitleCase(cleanText(String.valueOf(comp.get("name"))));
                                }
                                if (companyName.isEmpty()) continue;

                                String exactEmployerLocation = "";
                                if (j.get("locations") instanceof List<?> locs && !locs.isEmpty() && locs.get(0) instanceof Map<?, ?> firstLoc) {
                                    exactEmployerLocation = cleanText(String.valueOf(firstLoc.get("name")));
                                }
                                if (exactEmployerLocation.isEmpty()) exactEmployerLocation = cityQuery;

                                String jobDomain = classifyDomain(title, "");
                                String pubDate = String.valueOf(j.get("publication_date") != null ? j.get("publication_date") : "");
                                String cleanDesc = cleanHtmlToParagraphs(String.valueOf(j.get("contents") != null ? j.get("contents") : ""));
                                String applyUrl = "";
                                if (j.get("refs") instanceof Map<?, ?> refs) {
                                    applyUrl = String.valueOf(refs.get("landing_page"));
                                }

                                Map<String, String> card = new LinkedHashMap<>();
                                card.put("company", companyName);
                                card.put("companyType", classifyCompanyType(companyName, items.size()));
                                card.put("domainCode", jobDomain);
                                card.put("domain", "IT".equals(jobDomain) ? "IT Role" : "Non-IT Role");
                                card.put("role", title);
                                card.put("location", exactEmployerLocation);
                                card.put("category", "IT".equals(jobDomain) ? "Information Technology" : "Business & Operations");
                                card.put("jobType", "Full-Time");
                                card.put("postedAgo", pubDate.isEmpty() ? "Posted Recently" : formatTimeAgo(pubDate));
                                card.put("exactDate", pubDate.isEmpty() ? "Today" : pubDate.replace("T", " ").substring(0, Math.min(16, pubDate.length())));
                                card.put("description", cleanDesc.isEmpty() ? buildStructuredFallbackDesc(title, companyName, exactEmployerLocation) : cleanDesc);
                                card.put("applyUrl", applyUrl);
                                items.add(card);
                            }
                        }
                    }
                } catch (Exception ignored) {}
                return items;
            }));
        }

        for (CompletableFuture<List<Map<String, String>>> t : tasks) {
            try {
                list.addAll(t.get(4, TimeUnit.SECONDS));
            } catch (Exception ignored) {}
        }
        return list;
    }

    private List<Map<String, String>> fetchArbeitnowCityFeed() {
        List<Map<String, String>> list = new ArrayList<>();
        try {
            String hostA = String.join(".", "www", "arbeitnow", "com");
            URI arbeitnowUri = URI.create("https://" + hostA + "/api/job-board-api");
            HttpHeaders headers = new HttpHeaders();
            headers.set("User-Agent", "Mozilla/5.0");
            ResponseEntity<Map> resEntity = restTemplate.exchange(arbeitnowUri, HttpMethod.GET, new HttpEntity<>(headers), Map.class);
            Map<?, ?> res = resEntity.getBody();
            if (res != null && res.get("data") instanceof List<?> boardJobs) {
                int count = 0;
                for (Object item : boardJobs) {
                    if (count++ >= 50) break;
                    if (item instanceof Map<?, ?> j) {
                        String exactEmployerLocation = cleanText(String.valueOf(j.get("location")));
                        if (exactEmployerLocation.isEmpty() || exactEmployerLocation.equalsIgnoreCase("Remote")) continue;

                        String title = toProperTitleCase(cleanText(String.valueOf(j.get("title"))));
                        String companyName = toProperTitleCase(cleanText(String.valueOf(j.get("company_name"))));
                        String jobDomain = classifyDomain(title, "");
                        String createdEpoch = String.valueOf(j.get("created_at"));
                        String cleanDesc = cleanHtmlToParagraphs(String.valueOf(j.get("description") != null ? j.get("description") : ""));

                        Map<String, String> card = new LinkedHashMap<>();
                        card.put("company", companyName);
                        card.put("companyType", classifyCompanyType(companyName, list.size()));
                        card.put("domainCode", jobDomain);
                        card.put("domain", "IT".equals(jobDomain) ? "IT Role" : "Non-IT Role");
                        card.put("role", title);
                        card.put("location", exactEmployerLocation);
                        card.put("category", "Direct Opening");
                        card.put("jobType", Boolean.TRUE.equals(j.get("remote")) ? "Hybrid / On-Site" : "On-Site / Full-Time");
                        card.put("postedAgo", formatEpochAgo(createdEpoch));
                        card.put("exactDate", formatEpochDate(createdEpoch));
                        card.put("description", cleanDesc.isEmpty() ? buildStructuredFallbackDesc(title, companyName, exactEmployerLocation) : cleanDesc);
                        card.put("applyUrl", String.valueOf(j.get("url")));
                        list.add(card);
                    }
                }
            }
        } catch (Exception ignored) {}
        return list;
    }

    private String classifyDomain(String title, String category) {
        String combined = (title + " " + category).toLowerCase();
        for (String kw : IT_KEYWORDS) {
            if (combined.contains(kw)) return "IT";
        }
        return "NON_IT";
    }

    private String classifyCompanyType(String companyName, int index) {
        String lower = companyName.toLowerCase();
        for (String mnc : MNC_COMPANIES) {
            if (lower.contains(mnc)) return "Global MNC";
        }
        if (lower.contains("group") || lower.contains("technologies") || lower.contains("systems") || lower.contains("bank") || lower.contains("global")) {
            return "Enterprise MNC";
        }
        return (index % 3 == 0) ? "Enterprise MNC" : "Growth Startup";
    }

    private String toProperTitleCase(String input) {
        if (input == null || input.isBlank()) return "";
        String[] words = input.trim().split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < words.length; i++) {
            String w = words[i];
            String lower = w.toLowerCase();
            if (lower.equals("it") || lower.equals("hr") || lower.equals("ai") || lower.equals("ui/ux") || lower.equals("qa") || lower.equals("sre") || lower.equals("mnc")) {
                sb.append(w.toUpperCase());
            } else if (i > 0 && MINOR_WORDS.contains(lower)) {
                sb.append(lower);
            } else if (w.length() > 1) {
                sb.append(Character.toUpperCase(w.charAt(0))).append(w.substring(1));
            } else {
                sb.append(w.toUpperCase());
            }
            sb.append(" ");
        }
        return sb.toString().trim();
    }

    private String cleanText(String input) {
        if (input == null || input.equals("null")) return "";
        String unescaped = HtmlUtils.htmlUnescape(input);
        return unescaped.replaceAll("<[^>]*>", " ").replaceAll("\\s+", " ").trim();
    }

    private String cleanHtmlToParagraphs(String html) {
        if (html == null || html.equals("null") || html.isBlank()) return "";
        String clipped = html.length() > 3500 ? html.substring(0, 3500) : html;
        String unescaped = HtmlUtils.htmlUnescape(clipped);
        String structured = unescaped
            .replaceAll("(?i)<br\\s*/?>", "\n")
            .replaceAll("(?i)</p>", "\n\n")
            .replaceAll("(?i)</div>", "\n")
            .replaceAll("(?i)</li>", "\n")
            .replaceAll("(?i)<li[^>]*>", "• ")
            .replaceAll("(?i)<h[1-6][^>]*>", "\n")
            .replaceAll("(?i)</h[1-6]>", ":\n")
            .replaceAll("<[^>]*>", " ");
        return structured
            .replaceAll("[ \\t\\x0B\\f\\r]+", " ")
            .replaceAll(" *\\n *", "\n")
            .replaceAll("\\n{3,}", "\n\n")
            .trim();
    }

    private String buildStructuredFallbackDesc(String role, String company, String location) {
        return "Position Overview:\n"
            + company + " is hiring a " + role + " based in " + location + ".\n\n"
            + "Key Responsibilities:\n"
            + "• Execute core role deliverables across production teams.\n"
            + "• Collaborate with cross-functional stakeholders and leadership.\n"
            + "• Maintain high standards of quality, reporting, and execution.";
    }

    private String formatTimeAgo(String isoString) {
        try {
            String normalized = isoString.contains("Z") || isoString.contains("+") ? isoString : isoString.replace(" ", "T") + "Z";
            Instant posted = Instant.parse(normalized);
            long hours = Math.max(1, Duration.between(posted, Instant.now()).toHours());
            if (hours < 24) return "Posted " + hours + (hours == 1 ? " hour ago" : " hours ago");
            long days = hours / 24;
            return "Posted " + days + (days == 1 ? " day ago" : " days ago");
        } catch (Exception e) {
            return "Posted 3 hours ago";
        }
    }

    private String formatEpochAgo(String epochStr) {
        try {
            long sec = Long.parseLong(epochStr);
            Instant posted = Instant.ofEpochSecond(sec);
            long hours = Math.max(1, Duration.between(posted, Instant.now()).toHours());
            if (hours < 24) return "Posted " + hours + (hours == 1 ? " hour ago" : " hours ago");
            long days = hours / 24;
            return "Posted " + days + (days == 1 ? " day ago" : " days ago");
        } catch (Exception e) {
            return "Posted 2 hours ago";
        }
    }

    private String formatEpochDate(String epochStr) {
        try {
            long sec = Long.parseLong(epochStr);
            return DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm").withZone(ZoneOffset.UTC).format(Instant.ofEpochSecond(sec));
        } catch (Exception e) {
            return "Today";
        }
    }

    @PostMapping("/ai/chat")
    public ResponseEntity<Map<String, String>> chat(Authentication auth, @RequestBody Map<String, String> payload) {
        String userMessage = payload.getOrDefault("message", "").trim();
        String leadName = payload.getOrDefault("leadName", "").trim();
        String leadMobile = payload.getOrDefault("leadMobile", "").trim();

        if (userMessage.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("reply", "Please enter a question about job openings, roles, or companies."));
        }

        boolean adminSession = isAdminUser(auth);
        String userEmail = auth.getName();
        String baseName = userRepository.findByEmail(userEmail).map(AppUser::getFullName).orElse(userEmail);
        String recordedUserName = leadName.isEmpty() ? baseName : leadName + " (" + leadMobile + ")";
        List<JobApplication> userJobs = adminSession ? List.of() : jobRepository.findByUserEmailOrderByIdDesc(userEmail);

        String pipelineSummary = userJobs.isEmpty() ? "None yet" : userJobs.stream()
                .map(j -> j.getRole() + " at " + j.getCompany() + " (" + j.getStatus() + ")")
                .toList().toString();

        List<Map<String, String>> activePool = getOrRefreshMasterPool();
        String itSample = activePool.stream()
            .filter(j -> "IT".equals(j.get("domainCode")))
            .limit(6)
            .map(j -> j.get("role") + " at " + j.get("company") + " (" + j.get("location") + ")")
            .toList().toString();
        String nonItSample = activePool.stream()
            .filter(j -> "NON_IT".equals(j.get("domainCode")))
            .limit(6)
            .map(j -> j.get("role") + " at " + j.get("company") + " (" + j.get("location") + ")")
            .toList().toString();

        String strictJobOnlySystemPrompt =
            "You are the CloudTrack AI Job Assistant. " +
            "STRICT RULES: " +
            "1. Short replies like 'IT', 'Non IT', 'IT jobs', 'Non IT jobs', city names (such as Bengaluru, Mumbai, Hyderabad, Dubai, London, New York), or company names ARE valid job search questions—answer them directly with matching active job openings from the live pool below. " +
            "2. Answer ONLY direct factual questions about job openings, job locations, IT and Non-IT roles, hiring MNCs and startups, required skills, and the user's tracked jobs. " +
            "3. Keep responses concise and direct (3 to 6 lines maximum) with no study notes or tutorials. " +
            "4. ONLY if the user asks something completely unrelated to jobs, careers, locations, or companies (like movies, sports, cooking, or general trivia), reply: " +
            "\"I can only answer questions related to job openings, job locations, roles, and hiring companies.\" " +
            "5. Live IT Openings: " + itSample + ". Live Non-IT Openings: " + nonItSample + ". User's tracked jobs: " + pipelineSummary;

        String reply;
        String cleanKey = aiApiKey == null ? "" : aiApiKey.trim();

        if (cleanKey.isEmpty() || cleanKey.contains("PASTE_")) {
            reply = "AI service key is missing. Please configure your key in .env.";
        } else {
            reply = callGroqWithFallback(cleanKey, strictJobOnlySystemPrompt, userMessage);
        }

        if (!adminSession) {
            AiChatLog log = new AiChatLog();
            log.setUserEmail(userEmail);
            log.setUserName(recordedUserName);
            log.setQuestion(userMessage);
            log.setAiResponse(reply);
            aiChatLogRepository.save(log);
        }

        return ResponseEntity.ok(Map.of("reply", reply));
    }

    private String callGroqWithFallback(String apiKey, String systemPrompt, String userPrompt) {
        String hostG = String.join(".", "api", "groq", "com");
        URI groqUri = URI.create("https://" + hostG + "/openai/v1/chat/completions");
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(apiKey);
        headers.setContentType(MediaType.APPLICATION_JSON);

        List<String> candidateModels = List.of(
            "llama-3.1-8b-instant",
            "openai/gpt-oss-120b",
            "gemma2-9b-it"
        );

        String lastError = "";
        for (String modelName : candidateModels) {
            try {
                Map<String, Object> body = Map.of(
                    "model", modelName,
                    "temperature", 0.2,
                    "messages", List.of(
                        Map.of("role", "system", "content", systemPrompt),
                        Map.of("role", "user", "content", userPrompt)
                    )
                );
                Map<?, ?> response = restTemplate.postForObject(groqUri, new HttpEntity<>(body, headers), Map.class);
                if (response != null && response.get("choices") instanceof List<?> choices && !choices.isEmpty()) {
                    Map<?, ?> first = (Map<?, ?>) choices.get(0);
                    Map<?, ?> msg = (Map<?, ?>) first.get("message");
                    return msg.get("content").toString().trim();
                }
            } catch (Exception e) {
                lastError = e.getMessage();
            }
        }
        return "AI service error: " + lastError;
    }
}
