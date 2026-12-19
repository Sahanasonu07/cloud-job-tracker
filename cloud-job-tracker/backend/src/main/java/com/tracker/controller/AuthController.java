package com.tracker.controller;

import com.tracker.model.AiChatLog;
import com.tracker.model.AppUser;
import com.tracker.repository.AiChatLogRepository;
import com.tracker.repository.JobRepository;
import com.tracker.repository.UserRepository;
import com.tracker.security.JwtUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    private final UserRepository userRepository;
    private final JobRepository jobRepository;
    private final AiChatLogRepository aiChatLogRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    @Value("${ADMIN_EMAIL:admin@cloudtrack.ai}")
    private String adminEmail;

    public AuthController(UserRepository userRepository, JobRepository jobRepository,
                          AiChatLogRepository aiChatLogRepository, PasswordEncoder passwordEncoder, JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.jobRepository = jobRepository;
        this.aiChatLogRepository = aiChatLogRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }

    @PostMapping("/signup")
    public ResponseEntity<?> signup(@RequestBody Map<String, String> req) {
        String fullName = req.getOrDefault("fullName", "").trim();
        String mobileNumber = req.getOrDefault("mobileNumber", "").trim();
        String email = req.getOrDefault("email", "").trim().toLowerCase();
        String password = req.getOrDefault("password", "");
        String confirmPassword = req.getOrDefault("confirmPassword", "");

        Map<String, String> errors = new LinkedHashMap<>();
        if (fullName.length() < 2) errors.put("fullName", "Full Name Must Be at Least 2 Characters.");
        if (!mobileNumber.matches("\\d{10}")) errors.put("mobileNumber", "Enter a Valid 10-Digit Mobile Number.");
        if (email.isEmpty() || !email.contains("@")) errors.put("email", "Enter a Valid Email Address.");
        if (password.length() < 6) errors.put("password", "Password Must Be at Least 6 Characters.");
        if (!password.equals(confirmPassword)) errors.put("confirmPassword", "Passwords Do Not Match.");

        if (!errors.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("fieldErrors", errors));
        }

        if (userRepository.findByEmail(email).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("fieldErrors", Map.of("email", "An Account with This Email Already Exists.")));
        }

        AppUser user = new AppUser();
        user.setFullName(fullName);
        user.setMobileNumber(mobileNumber);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setRole(email.equalsIgnoreCase(adminEmail) ? "ADMIN" : "USER");
        user.setTargetRole("Software Engineer");
        user.setPreferredLocation("Bengaluru");
        userRepository.save(user);

        String token = jwtUtil.generateToken(user.getEmail());
        return ResponseEntity.ok(buildAuthResponse(user, token));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> req) {
        String email = req.getOrDefault("email", "").trim().toLowerCase();
        String password = req.getOrDefault("password", "");
        boolean adminOnly = "true".equalsIgnoreCase(req.getOrDefault("adminOnly", "false"));

        Optional<AppUser> optUser = userRepository.findByEmail(email);
        if (optUser.isEmpty() || !passwordEncoder.matches(password, optUser.get().getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("fieldErrors", Map.of("password", "Invalid Email Address or Password.")));
        }

        AppUser user = optUser.get();
        if (adminOnly && !"ADMIN".equalsIgnoreCase(user.getRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Map.of("fieldErrors", Map.of("email", "This Account Does Not Have Admin Privileges.")));
        }

        String token = jwtUtil.generateToken(user.getEmail());
        return ResponseEntity.ok(buildAuthResponse(user, token));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody Map<String, String> req) {
        String email = req.getOrDefault("email", "").trim().toLowerCase();
        String newPassword = req.getOrDefault("newPassword", "");

        if (newPassword.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("fieldErrors", Map.of("newPassword", "Password Must Be at Least 6 Characters.")));
        }

        Optional<AppUser> optUser = userRepository.findByEmail(email);
        if (optUser.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("fieldErrors", Map.of("email", "No Account Found with This Email Address.")));
        }

        AppUser user = optUser.get();
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        return ResponseEntity.ok(Map.of("message", "Password Updated Successfully. Please Sign In."));
    }

    @PutMapping("/me")
    public ResponseEntity<?> updateProfile(Authentication auth, @RequestBody Map<String, String> req) {
        AppUser user = userRepository.findByEmail(auth.getName()).orElseThrow();
        String fullName = req.getOrDefault("fullName", "").trim();
        String targetRole = req.getOrDefault("targetRole", "").trim();
        String preferredLocation = req.getOrDefault("preferredLocation", "").trim();
        String newPassword = req.getOrDefault("newPassword", "");

        if (fullName.length() < 2) {
            return ResponseEntity.badRequest().body(Map.of("fieldErrors", Map.of("fullName", "Full Name Must Be at Least 2 Characters.")));
        }
        if (!newPassword.isEmpty() && newPassword.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("fieldErrors", Map.of("newPassword", "Password Must Be at Least 6 Characters.")));
        }

        user.setFullName(fullName);
        if (!targetRole.isEmpty()) user.setTargetRole(targetRole);
        if (!preferredLocation.isEmpty()) user.setPreferredLocation(preferredLocation);
        if (!newPassword.isEmpty()) user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        String token = jwtUtil.generateToken(user.getEmail());
        return ResponseEntity.ok(buildAuthResponse(user, token));
    }

    @GetMapping("/admin/database")
    public ResponseEntity<?> getAdminDatabase(Authentication auth) {
        AppUser requester = userRepository.findByEmail(auth.getName()).orElse(null);
        if (requester == null || !"ADMIN".equalsIgnoreCase(requester.getRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Access Denied"));
        }

        List<AppUser> allUsers = userRepository.findAll();
        Set<String> adminEmails = allUsers.stream()
            .filter(u -> "ADMIN".equalsIgnoreCase(u.getRole()))
            .map(u -> u.getEmail().toLowerCase())
            .collect(Collectors.toSet());

        List<Map<String, Object>> candidateUsers = allUsers.stream()
            .filter(u -> !"ADMIN".equalsIgnoreCase(u.getRole()))
            .map(u -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", u.getId());
                m.put("fullName", u.getFullName());
                m.put("mobileNumber", u.getMobileNumber() != null ? u.getMobileNumber() : "");
                m.put("email", u.getEmail());
                m.put("role", u.getRole());
                m.put("targetRole", u.getTargetRole());
                m.put("preferredLocation", u.getPreferredLocation());
                m.put("jobCount", jobRepository.findByUserEmailOrderByIdDesc(u.getEmail()).size());
                return m;
            })
            .toList();

        List<AiChatLog> candidateLogs = aiChatLogRepository.findAll().stream().sorted(Comparator.comparing(AiChatLog::getId, Comparator.nullsLast(Comparator.reverseOrder())))
            .filter(l -> l.getUserEmail() == null || !adminEmails.contains(l.getUserEmail().toLowerCase()))
            .toList();

        long totalCandidateJobs = jobRepository.findAll().stream()
            .filter(j -> j.getUserEmail() == null || !adminEmails.contains(j.getUserEmail().toLowerCase()))
            .count();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("totalUsers", candidateUsers.size());
        out.put("totalJobs", totalCandidateJobs);
        out.put("totalAiQueries", candidateLogs.size());
        out.put("users", candidateUsers);
        out.put("aiLogs", candidateLogs);
        return ResponseEntity.ok(out);
    }

    private Map<String, Object> buildAuthResponse(AppUser user, String token) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("token", token);
        map.put("email", user.getEmail());
        map.put("fullName", user.getFullName());
        map.put("mobileNumber", user.getMobileNumber() != null ? user.getMobileNumber() : "");
        map.put("role", user.getRole());
        map.put("targetRole", user.getTargetRole());
        map.put("preferredLocation", user.getPreferredLocation());
        return map;
    }
}
