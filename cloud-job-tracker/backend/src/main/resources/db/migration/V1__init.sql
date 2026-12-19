CREATE TABLE IF NOT EXISTS job_applications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    company VARCHAR(150) NOT NULL,
    role VARCHAR(150) NOT NULL,
    location VARCHAR(150) NOT NULL,
    status VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO job_applications (company, role, location, status) VALUES
('Platinus Technologies', 'DevOps & Cloud Engineer', 'Bengaluru', 'INTERVIEW'),
('Gemba Concepts', 'Full-Stack Java Developer', 'Bengaluru / Dubai', 'APPLIED');
