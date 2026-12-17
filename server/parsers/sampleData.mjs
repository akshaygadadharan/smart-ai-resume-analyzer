export const SAMPLE_DATA = {
  resumes: [
    {
      id: 'sample-swe',
      label: 'Arjun — Full-Stack Software Engineer (Strong)',
      track: 'software_dev',
      fileName: 'Arjun_SWE.txt',
      text: `Arjun
Kochi, Kerala | arjun@example.com | +91 98470 55192 | https://linkedin.com/in/arjun | https://github.com/arjun

PROFESSIONAL SUMMARY
Full-Stack Software Engineer with 4+ years of experience architecting high-throughput web applications and distributed APIs using TypeScript, React, Node.js, and PostgreSQL. Delivered 40% latency reductions and scaled real-time workflows to 250k+ monthly active users.

TECHNICAL SKILLS
Languages: TypeScript, JavaScript, Python, SQL
Frontend & UI: React, Next.js, HTML5, CSS3, Tailwind CSS, Redux, WCAG Accessibility
Backend & APIs: Node.js, Express.js, REST APIs, GraphQL, Microservices, Jest, Playwright
Databases & Cloud: PostgreSQL, Redis, Docker, Kubernetes, AWS, CI/CD, GitHub Actions

EXPERIENCE
Senior Software Engineer | CloudPulse Inc. | Jan 2023 - Present
- Architected a multi-tenant analytics dashboard in React and TypeScript serving 250k+ monthly active users, cutting initial page LCP by 42%.
- Engineered Node.js and PostgreSQL microservices with Redis caching, reducing p95 API latency from 480ms to 115ms.
- Implemented automated Jest and Playwright CI/CD pipelines via GitHub Actions, decreasing production regressions by 58%.
- Mentored 4 junior engineers through biweekly architecture reviews and standardized REST API error contracts.

Software Engineer | FinLedger Systems | Jun 2021 - Dec 2022
- Built idempotent payment reconciliation endpoints in Node.js and Express.js processing $14M+ in monthly transaction volume.
- Refactored legacy SQL reporting queries and added composite indexes in PostgreSQL, speeding up batch jobs by 3.4x.
- Worked on internal admin tooling and helped with Docker containerization for staging environments.

PROJECTS
PulseQueue — Distributed Job Scheduler
- Designed a fault-tolerant Redis-backed task queue with exponential backoff and Prometheus metrics dashboard.

EDUCATION
B.Tech in Computer Science | NIT Calicut | 2017 - 2021

CERTIFICATIONS
AWS Certified Developer - Associate`,
    },
    {
      id: 'sample-swe-junior',
      label: 'Ananya — Junior Developer (Needs Bullet & ATS Polish)',
      track: 'software_dev',
      fileName: 'Ananya_Junior.txt',
      text: `Ananya
ananya@example.com

Objective
Hardworking team player and self-starter looking for a software engineering role where I can grow my skills and contribute to your company.

Skills
JavaScript, React, HTML, CSS, Node.js, Git, MongoDB

Experience
Software Developer Intern | BrightWeb Studio | May 2024 - Aug 2024
- Responsible for frontend bug fixes on client websites.
- Worked on React components and helped with API integration.
- Participated in daily standups and assisted in testing new features.

Projects
Task Tracker App
- Built a to-do list web app using React and MongoDB.
- Added user login and dark mode toggle.

Education
B.Tech in Information Technology | Cochin University (CUSAT) | 2021 - 2025`,
    },
    {
      id: 'sample-sec',
      label: 'Akshay — Cybersecurity & AppSec Analyst',
      track: 'cybersecurity',
      fileName: 'Akshay_Sec.txt',
      text: `Akshay
Thiruvananthapuram, Kerala | akshay@example.com | +91 94471 55148 | https://linkedin.com/in/akshay

PROFESSIONAL SUMMARY
Application Security & SOC Engineer with 3.5+ years securing cloud-native services, automating SAST/DAST gates, and leading incident triage across AWS and Kubernetes environments.

TECHNICAL SKILLS
Cybersecurity: SIEM (Splunk), Incident Response, Vulnerability Management, OWASP Top 10, Burp Suite, Threat Modeling, IAM, Zero Trust, SOC 2
Cloud & Code: AWS, Docker, Kubernetes, Linux, Python, Bash, CI/CD, GitHub Actions, TLS

EXPERIENCE
Security Engineer | ShieldGrid Technologies | Mar 2023 - Present
- Automated SAST and container vulnerability scanning across 45+ CI/CD pipelines, reducing critical CVE remediation time by 64%.
- Led Splunk SIEM detection engineering and incident response playbooks, cutting mean time to detect (MTTD) from 42 mins to 9 mins.
- Hardened AWS IAM least-privilege policies and OIDC workload identity across 12 production microservices.

SOC Analyst | CyberSentinel Corp | Jul 2021 - Feb 2023
- Triaged 120+ weekly security alerts across endpoint, firewall, and cloud telemetry with 98% SLA adherence.
- Conducted OWASP-aligned threat modeling and code reviews with backend teams prior to SOC 2 Type II audit.

CERTIFICATIONS
CompTIA Security+, AWS Certified Security - Specialty

EDUCATION
B.Tech in Cybersecurity | College of Engineering Trivandrum | 2017 - 2021`,
    },
    {
      id: 'sample-data',
      label: 'Karthik — Data Analyst & ML Practitioner',
      track: 'data_analytics',
      fileName: 'Karthik_Data.txt',
      text: `Karthik
Kozhikode, Kerala | karthik@example.com | +91 98952 55183 | https://linkedin.com/in/karthik | https://github.com/karthik

PROFESSIONAL SUMMARY
Data & ML Analyst with 3+ years turning multi-million-row product telemetry into revenue-driving forecasts, A/B experiments, and executive BI dashboards.

TECHNICAL SKILLS
Data & AI: Python, SQL, Pandas, NumPy, Scikit-learn, PyTorch, A/B Testing, Statistical Modeling, Airflow, dbt, Tableau, Power BI
Databases & Cloud: PostgreSQL, Snowflake, BigQuery, AWS, Docker

EXPERIENCE
Senior Data Analyst | RetailMetric AI | Feb 2023 - Present
- Built automated Airflow and dbt ETL pipelines in Snowflake processing 18M+ daily clickstream events with 99.7% freshness SLA.
- Designed gradient-boosted churn prediction models in Scikit-learn that lifted 90-day retention by 11% ($640k annualized impact).
- Delivered Tableau executive KPI dashboards tracking cohort LTV, CAC, and experiment lift across 6 product squads.

Data Analyst | UrbanTransit Labs | Aug 2021 - Jan 2023
- Ran 24+ controlled A/B tests on pricing and onboarding funnels, increasing paid conversion by 8.4%.
- Wrote complex SQL cohort queries and automated weekly Python reporting, saving 10 hrs/week of analyst effort.

EDUCATION
M.Sc. in Data Analytics | Cochin University of Science and Technology | 2020 - 2021`,
    },
    {
      id: 'sample-pm',
      label: 'Lakshmi — Engineering & Product Manager',
      track: 'management',
      fileName: 'Lakshmi_PM.txt',
      text: `Lakshmi
Ernakulam, Kerala | lakshmi@example.com | +91 97450 55177 | https://linkedin.com/in/lakshmi

PROFESSIONAL SUMMARY
Technical Product & Engineering Manager with 6+ years leading cross-functional SaaS platform squads (14+ engineers, designers, and analysts), owning multi-quarter roadmaps, OKRs, and enterprise reliability KPIs.

TECHNICAL SKILLS
Management & Strategy: Product Strategy, Roadmapping, OKRs & KPIs, Agile / Scrum, Stakeholder Management, P&L & Budget Forecasting, Hiring & Mentoring
Technical Fluency: REST APIs, Microservices, SQL, AWS, A/B Testing, Observability, CI/CD

EXPERIENCE
Engineering & Product Lead | ScaleFlow Cloud | Apr 2022 - Present
- Directed 2 cross-functional squads (14 engineers) to launch self-serve enterprise billing, growing ARR by $2.8M within 3 quarters.
- Established quarterly OKR cadence and DORA metrics tracking, lifting deployment frequency by 2.5x while maintaining 99.95% SLA.
- Partnered with Security and Enterprise Sales stakeholders to deliver SOC 2 readiness, unblocking 18 Fortune 500 deals.

Technical Product Manager | OrbitWork | Jun 2019 - Mar 2022
- Owned API platform roadmap serving 400+ B2B integrations and cut customer onboarding time by 45%.
- Mentored 3 associate PMs and led agile sprint planning across distributed teams.

CERTIFICATIONS
Certified ScrumMaster (CSM), Pragmatic Institute PMC-III

EDUCATION
MBA & B.Tech in Computer Engineering | IIM Kozhikode`,
    },
    {
      id: 'sample-fin',
      label: 'Rohan — FP&A & Strategy Lead (Finance Track)',
      track: 'finance_consulting',
      fileName: 'Rohan_Finance.txt',
      text: `Rohan
Thrissur, Kerala | rohan@example.com | +91 99470 55164 | https://linkedin.com/in/rohan

PROFESSIONAL SUMMARY
Corporate Finance & FP&A Lead with 5+ years driving three-statement financial modeling, DCF valuations, M&A due diligence, and multi-entity NetSuite variance reporting across SaaS and industrial portfolios.

TECHNICAL SKILLS
Finance & Strategy: Financial Modeling, DCF, Valuation, FP&A, Variance Analysis, M&A Due Diligence, Budgeting, P&L Management
Tools & Data: Excel, VBA, SQL, Tableau, NetSuite, SAP

EXPERIENCE
Senior FP&A Manager | Apex Capital Partners | Mar 2023 - Present
- Built automated three-statement and DCF valuation models in Excel and VBA for $140M+ acquisition targets, shortening diligence turnaround by 35%.
- Directed monthly P&L variance analysis across 4 business units ($85M ARR), uncovering $2.1M in gross margin savings.

Financial Analyst | NorthStar Advisory | Jul 2020 - Feb 2023
- Partnered with CFO stakeholders on quarterly EBITDA forecasting and NetSuite ERP reconciliation with 99.4% forecast accuracy.

EDUCATION
B.Com & MBA Finance | Rajagiri Business School, Kochi | 2016 - 2020`,
    },
  ],
  jobDescriptions: [
    {
      id: 'jd-swe',
      label: 'Senior Full-Stack Engineer (TypeScript / React / Node / Cloud)',
      track: 'software_dev',
      text: `Senior Full-Stack Software Engineer
Company: NovaScale Cloud

We are seeking a Senior Full-Stack Software Engineer with 3+ years of production experience building high-performance SaaS applications.

Required Qualifications:
- Strong proficiency in TypeScript, React, Next.js, and modern HTML/CSS.
- Proven backend expertise with Node.js, Express.js or FastAPI, REST APIs, and PostgreSQL.
- Hands-on experience with Redis caching, Docker, Kubernetes, and CI/CD (GitHub Actions).
- Track record of optimizing web performance (Core Web Vitals / LCP) and API latency.
- Automated testing experience with Jest, Vitest, or Playwright.

Preferred / Nice to Have:
- Experience with GraphQL, Terraform, OpenTelemetry observability, and mentoring engineers.`,
    },
    {
      id: 'jd-sec',
      label: 'Application & Cloud Security Engineer',
      track: 'cybersecurity',
      text: `Application & Cloud Security Engineer
Company: ApexTrust Security

We are hiring an Application & Cloud Security Engineer with 3+ years of hands-on experience protecting cloud-native workloads.

Required Qualifications:
- Deep understanding of OWASP Top 10, threat modeling, SAST/DAST, and vulnerability management.
- Experience securing AWS IAM, Zero Trust architectures, Docker, and Kubernetes clusters.
- Proficiency in SIEM monitoring (Splunk or Sentinel), incident response, and Python or Bash automation.
- Experience supporting SOC 2 or ISO 27001 compliance audits.

Preferred:
- Penetration testing tools (Burp Suite), Terraform security, CISSP or AWS Security Specialty.`,
    },
    {
      id: 'jd-data',
      label: 'Senior Data Scientist / Analytics Engineer',
      track: 'data_analytics',
      text: `Senior Data Scientist & Analytics Engineer
Company: MetricWave AI

Looking for a Senior Data practitioner with 3+ years of experience building predictive models and scalable analytics pipelines.

Required Qualifications:
- Expert in Python (Pandas, NumPy, Scikit-learn) and advanced SQL.
- Experience building ETL/ELT pipelines with Airflow, dbt, or Apache Spark in Snowflake or BigQuery.
- Strong background in A/B testing, statistical modeling, and executive Tableau or Power BI dashboards.

Preferred:
- Deep Learning with PyTorch, NLP / LLMs / RAG workflows, and Docker.`,
    },
    {
      id: 'jd-pm',
      label: 'Technical Product / Engineering Manager',
      track: 'management',
      text: `Technical Product / Engineering Manager
Company: Horizon Enterprise

Seeking a Technical Product & Engineering Manager with 5+ years of experience driving B2B SaaS roadmaps and leading cross-functional teams.

Required Qualifications:
- Proven ownership of product strategy, multi-quarter roadmapping, OKRs, and KPIs.
- Strong stakeholder management, Agile/Scrum leadership, and people mentoring across 10+ team members.
- Technical fluency in REST APIs, Microservices, SQL, AWS, and A/B testing metrics.

Preferred:
- Experience with P&L / budget management, enterprise SOC 2 launches, and CSM or PMP certification.`,
    },
    {
      id: 'jd-fin',
      label: 'Senior FP&A & Corporate Strategy Manager',
      track: 'finance_consulting',
      text: `Senior FP&A & Corporate Strategy Manager
Company: Summit Equity Group

Seeking a Senior FP&A Manager with 4+ years of experience owning corporate financial modeling, forecasting, and executive decision support.

Required Qualifications:
- Advanced proficiency in three-statement financial modeling, DCF valuation, and FP&A variance analysis.
- Mastery of Excel/VBA, SQL, and ERP platforms (NetSuite or SAP).
- Track record partnering with executive stakeholders on P&L, EBITDA margin optimization, and M&A due diligence.

Preferred:
- Experience building Tableau dashboards and CFA/FMVA progress.`,
    },
    {
      id: 'jd-devops',
      label: 'Senior Cloud SRE & DevOps Engineer',
      track: 'cloud_devops',
      text: `Senior Cloud SRE & DevOps Engineer
Company: Nimbus Reliability Cloud

Seeking a Cloud & DevOps Engineer with 3+ years of experience operating resilient AWS and Kubernetes production workloads.

Required Qualifications:
- Strong proficiency with AWS, Docker, Kubernetes, and Terraform / Infrastructure as Code.
- Proven CI/CD automation (GitHub Actions), Linux administration, and Python or Bash scripting.
- Hands-on observability experience (OpenTelemetry, Prometheus, Grafana) and SLA/SLO incident response.

Preferred:
- PostgreSQL high-availability tuning, Redis, and GCP or Azure multi-cloud exposure.`,
    },
    {
      id: 'jd-mkt',
      label: 'Growth Marketing & Revenue Analytics Lead',
      track: 'growth_marketing',
      text: `Growth Marketing & Revenue Analytics Lead
Company: Velocity Commerce

Looking for a Growth & Revenue Lead with 3+ years of experience driving B2B/B2C acquisition, lifecycle retention, and funnel analytics.

Required Qualifications:
- Proven ownership of SEO/SEM, paid acquisition ROAS, CAC/LTV modeling, and conversion rate optimization.
- Hands-on fluency with Google Analytics, A/B testing, SQL, and CRM lifecycle campaigns (HubSpot or Salesforce).
- Executive KPI reporting in Tableau or Power BI and cross-functional stakeholder leadership.

Preferred:
- Python data analysis, product strategy, and multi-touch attribution modeling.`,
    },
  ],
};
