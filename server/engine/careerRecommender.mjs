// Career Role Recommendation & Missing-Skill Course Recommendation Engine (100% pure JS).

const ROLE_PROFILES = [
  {
    roleId: 'role-fullstack',
    title: 'Full-Stack Software Engineer',
    trackId: 'software_dev',
    coreSkills: ['TypeScript', 'JavaScript', 'React', 'Node.js', 'REST APIs', 'PostgreSQL', 'Git / GitHub'],
    bonusSkills: ['Next.js', 'Docker', 'Redis', 'CI/CD', 'Automated Testing'],
    minYears: 1,
    summary: 'Builds end-to-end web interfaces, APIs, and relational data layers.',
  },
  {
    roleId: 'role-frontend',
    title: 'Frontend / UI Engineer',
    trackId: 'software_dev',
    coreSkills: ['JavaScript', 'TypeScript', 'React', 'HTML / CSS', 'Tailwind CSS', 'Web Performance / Core Web Vitals'],
    bonusSkills: ['Next.js', 'Accessibility (WCAG / a11y)', 'Redux / State Management', 'Automated Testing'],
    minYears: 0,
    summary: 'Specializes in responsive UI architecture, accessibility, and Core Web Vitals.',
  },
  {
    roleId: 'role-backend',
    title: 'Backend / Distributed Systems Engineer',
    trackId: 'software_dev',
    coreSkills: ['Node.js', 'Python', 'REST APIs', 'PostgreSQL', 'Microservices', 'Redis', 'Docker'],
    bonusSkills: ['Kafka / Message Queues', 'Kubernetes', 'GraphQL', 'System Design & Architecture'],
    minYears: 2,
    summary: 'Designs scalable APIs, caching layers, and fault-tolerant backend services.',
  },
  {
    roleId: 'role-devops',
    title: 'Cloud / DevOps & SRE Engineer',
    trackId: 'cloud_devops',
    coreSkills: ['AWS', 'Docker', 'Kubernetes', 'Terraform / IaC', 'CI/CD', 'Linux', 'Observability & Monitoring'],
    bonusSkills: ['Python', 'Bash / Shell', 'Google Cloud (GCP)', 'Azure'],
    minYears: 2,
    summary: 'Automates cloud infrastructure, Kubernetes orchestration, and SLA/SLO observability.',
  },
  {
    roleId: 'role-appsec',
    title: 'Application & Cloud Security Engineer',
    trackId: 'cybersecurity',
    coreSkills: ['Application Security (OWASP)', 'IAM & Zero Trust', 'Vulnerability Management', 'AWS', 'Docker', 'Python'],
    bonusSkills: ['Penetration Testing', 'Compliance (SOC 2 / ISO 27001)', 'Kubernetes', 'CI/CD'],
    minYears: 2,
    summary: 'Secures cloud workloads, CI/CD pipelines, and application architectures.',
  },
  {
    roleId: 'role-soc',
    title: 'SOC / Incident Response Analyst',
    trackId: 'cybersecurity',
    coreSkills: ['SIEM / Log Analysis', 'Incident Response', 'Network Security', 'Vulnerability Management', 'Linux'],
    bonusSkills: ['Python', 'Bash / Shell', 'Compliance (SOC 2 / ISO 27001)', 'IAM & Zero Trust'],
    minYears: 0,
    summary: 'Monitors security telemetry, triages alerts, and leads incident containment.',
  },
  {
    roleId: 'role-ds',
    title: 'Data Scientist & ML Engineer',
    trackId: 'data_analytics',
    coreSkills: ['Python', 'SQL', 'Machine Learning', 'Pandas / NumPy', 'A/B Testing & Statistics'],
    bonusSkills: ['Deep Learning / PyTorch', 'NLP / LLMs', 'Docker', 'Snowflake / Data Warehouse'],
    minYears: 1,
    summary: 'Develops predictive models, experiments, and production ML workflows.',
  },
  {
    roleId: 'role-data-eng',
    title: 'Data & Analytics Engineer',
    trackId: 'data_analytics',
    coreSkills: ['SQL', 'Python', 'Apache Spark / Airflow', 'Snowflake / Data Warehouse', 'Tableau / Power BI'],
    bonusSkills: ['PostgreSQL', 'AWS', 'Docker', 'A/B Testing & Statistics'],
    minYears: 1,
    summary: 'Builds reliable ETL/ELT data pipelines, warehouse models, and executive BI.',
  },
  {
    roleId: 'role-tpm',
    title: 'Technical Product Manager',
    trackId: 'management',
    coreSkills: ['Product Strategy & Roadmapping', 'OKRs & KPIs', 'Agile / Scrum', 'Stakeholder Management', 'REST APIs'],
    bonusSkills: ['SQL', 'A/B Testing & Statistics', 'Communication & Presentation', 'Microservices'],
    minYears: 2,
    summary: 'Owns product vision, KPIs, and cross-functional technical delivery.',
  },
  {
    roleId: 'role-em',
    title: 'Engineering Manager / Tech Lead',
    trackId: 'management',
    coreSkills: ['People Leadership & Mentoring', 'System Design & Architecture', 'Agile / Scrum', 'Stakeholder Management', 'OKRs & KPIs'],
    bonusSkills: ['CI/CD', 'Microservices', 'AWS', 'Budget & Vendor Management'],
    minYears: 4,
    summary: 'Leads engineering teams, architectural execution, and delivery velocity.',
  },
  {
    roleId: 'role-fpa',
    title: 'FP&A & Corporate Strategy Manager',
    trackId: 'finance_consulting',
    coreSkills: ['Financial Modeling & DCF', 'FP&A & Variance Analysis', 'Excel / VBA & Macros', 'SQL', 'Budget & Vendor Management'],
    bonusSkills: ['SAP / NetSuite / ERP', 'Due Diligence & M&A', 'Tableau / Power BI', 'Stakeholder Management'],
    minYears: 2,
    summary: 'Drives three-statement modeling, EBITDA forecasting, and executive decision support.',
  },
  {
    roleId: 'role-growth',
    title: 'Growth & Lifecycle Marketing Manager',
    trackId: 'growth_marketing',
    coreSkills: ['Google Analytics (GA4)', 'SEO / SEM & Organic Growth', 'CRM & Lifecycle (HubSpot / Salesforce)', 'Paid Acquisition & ROAS', 'Conversion Rate Optimization (CRO)'],
    bonusSkills: ['A/B Testing & Statistics', 'SQL', 'Communication & Presentation'],
    minYears: 1,
    summary: 'Optimizes acquisition funnels, lifecycle retention, and multi-channel ROAS.',
  },
];

const COURSE_CATALOG = {
  TypeScript: {
    title: 'TypeScript for Modern Web Apps (Total TypeScript / Exercism)',
    provider: 'TypeScript Handbook & Exercism',
    level: 'Intermediate',
    duration: '12 hrs',
    cost: 'Free',
    url: 'https://www.typescriptlang.org/docs/',
  },
  'Next.js': {
    title: 'Next.js App Router Foundations',
    provider: 'Vercel Learn',
    level: 'Intermediate',
    duration: '8 hrs',
    cost: 'Free',
    url: 'https://nextjs.org/learn',
  },
  React: {
    title: 'Meta Front-End Developer — React Specialization',
    provider: 'Coursera / Meta',
    level: 'Beginner–Intermediate',
    duration: '24 hrs',
    cost: 'Audit Free',
    url: 'https://www.coursera.org/professional-certificates/meta-front-end-developer',
  },
  'Node.js': {
    title: 'Back End Development and APIs (Node.js & Express)',
    provider: 'freeCodeCamp',
    level: 'Intermediate',
    duration: '20 hrs',
    cost: 'Free',
    url: 'https://www.freecodecamp.org/learn/back-end-development-and-apis/',
  },
  PostgreSQL: {
    title: 'PostgreSQL for Everybody Specialization',
    provider: 'Coursera / University of Michigan',
    level: 'Intermediate',
    duration: '18 hrs',
    cost: 'Audit Free',
    url: 'https://www.coursera.org/specializations/postgresql-for-everybody',
  },
  GraphQL: {
    title: 'Odyssey GraphQL Full-Stack Tutorials',
    provider: 'Apollo GraphQL',
    level: 'Intermediate',
    duration: '6 hrs',
    cost: 'Free',
    url: 'https://www.apollographql.com/tutorials/',
  },
  Docker: {
    title: 'Docker & Containers Getting Started Workshop',
    provider: 'Docker Docs / Play with Docker',
    level: 'Beginner–Intermediate',
    duration: '6 hrs',
    cost: 'Free',
    url: 'https://docs.docker.com/get-started/',
  },
  Kubernetes: {
    title: 'Introduction to Kubernetes (LFS158x)',
    provider: 'edX / Linux Foundation',
    level: 'Intermediate',
    duration: '16 hrs',
    cost: 'Audit Free',
    url: 'https://www.edx.org/learn/kubernetes/the-linux-foundation-introduction-to-kubernetes',
  },
  'Terraform / IaC': {
    title: 'HashiCorp Terraform Associate Learning Track',
    provider: 'HashiCorp Developer',
    level: 'Intermediate',
    duration: '10 hrs',
    cost: 'Free',
    url: 'https://developer.hashicorp.com/terraform/tutorials',
  },
  AWS: {
    title: 'AWS Cloud Practitioner & Solutions Architect Labs',
    provider: 'AWS Skill Builder',
    level: 'Beginner–Intermediate',
    duration: '20 hrs',
    cost: 'Free Tier',
    url: 'https://skillbuilder.aws/',
  },
  'Observability & Monitoring': {
    title: 'OpenTelemetry & Prometheus Observability Guide',
    provider: 'CNCF / OpenTelemetry',
    level: 'Intermediate',
    duration: '8 hrs',
    cost: 'Free',
    url: 'https://opentelemetry.io/docs/',
  },
  'CI/CD': {
    title: 'Automating Workflows with GitHub Actions',
    provider: 'GitHub Skills',
    level: 'Beginner–Intermediate',
    duration: '5 hrs',
    cost: 'Free',
    url: 'https://skills.github.com/',
  },
  'Automated Testing': {
    title: 'Full-Stack Testing with Jest & Playwright',
    provider: 'Playwright / Testing Library Docs',
    level: 'Intermediate',
    duration: '8 hrs',
    cost: 'Free',
    url: 'https://playwright.dev/docs/intro',
  },
  'Web Performance / Core Web Vitals': {
    title: 'Learn Performance & Core Web Vitals',
    provider: 'Google web.dev',
    level: 'Intermediate',
    duration: '6 hrs',
    cost: 'Free',
    url: 'https://web.dev/learn/performance',
  },
  'Application Security (OWASP)': {
    title: 'Web Security Academy (OWASP Top 10 Labs)',
    provider: 'PortSwigger',
    level: 'Intermediate–Advanced',
    duration: '25 hrs',
    cost: 'Free',
    url: 'https://portswigger.net/web-security',
  },
  'Penetration Testing': {
    title: 'Junior Penetration Tester & AppSec Labs',
    provider: 'TryHackMe / PortSwigger',
    level: 'Intermediate',
    duration: '30 hrs',
    cost: 'Freemium',
    url: 'https://tryhackme.com/',
  },
  'SIEM / Log Analysis': {
    title: 'Microsoft Sentinel & Splunk Security Monitoring',
    provider: 'Microsoft Learn / Splunk Education',
    level: 'Intermediate',
    duration: '12 hrs',
    cost: 'Free',
    url: 'https://learn.microsoft.com/en-us/training/',
  },
  'IAM & Zero Trust': {
    title: 'Zero Trust & Cloud Identity Architecture',
    provider: 'Microsoft Learn / AWS Security',
    level: 'Intermediate',
    duration: '8 hrs',
    cost: 'Free',
    url: 'https://learn.microsoft.com/en-us/security/zero-trust/',
  },
  'Compliance (SOC 2 / ISO 27001)': {
    title: 'Cybersecurity Governance, Risk & Compliance (NIST / SOC 2)',
    provider: 'Coursera / ISC2',
    level: 'Intermediate',
    duration: '14 hrs',
    cost: 'Audit Free',
    url: 'https://www.coursera.org/learn/cybersecurity-compliance-framework-standards-regulations',
  },
  Python: {
    title: 'Scientific Computing with Python',
    provider: 'freeCodeCamp',
    level: 'Beginner–Intermediate',
    duration: '20 hrs',
    cost: 'Free',
    url: 'https://www.freecodecamp.org/learn/scientific-computing-with-python/',
  },
  SQL: {
    title: 'Advanced SQL & Relational Modeling',
    provider: 'Kaggle Learn / Mode Analytics',
    level: 'Beginner–Intermediate',
    duration: '8 hrs',
    cost: 'Free',
    url: 'https://www.kaggle.com/learn/intro-to-sql',
  },
  'Machine Learning': {
    title: 'Machine Learning Specialization',
    provider: 'DeepLearning.AI & Stanford (Coursera)',
    level: 'Intermediate',
    duration: '32 hrs',
    cost: 'Audit Free',
    url: 'https://www.coursera.org/specializations/machine-learning-introduction',
  },
  'Deep Learning / PyTorch': {
    title: 'Deep Learning & PyTorch Fundamentals',
    provider: 'DeepLearning.AI / PyTorch',
    level: 'Intermediate–Advanced',
    duration: '24 hrs',
    cost: 'Free / Audit',
    url: 'https://pytorch.org/tutorials/',
  },
  'NLP / LLMs': {
    title: 'Generative AI with Large Language Models & RAG',
    provider: 'DeepLearning.AI',
    level: 'Intermediate',
    duration: '16 hrs',
    cost: 'Audit Free',
    url: 'https://www.deeplearning.ai/short-courses/',
  },
  'Apache Spark / Airflow': {
    title: 'Data Engineering Pipelines with Airflow & dbt',
    provider: 'Astronomer / dbt Learn',
    level: 'Intermediate',
    duration: '12 hrs',
    cost: 'Free',
    url: 'https://courses.getdbt.com/',
  },
  'Snowflake / Data Warehouse': {
    title: 'Snowflake Hands-On Essentials: Data Warehousing',
    provider: 'Snowflake University',
    level: 'Beginner–Intermediate',
    duration: '8 hrs',
    cost: 'Free',
    url: 'https://learn.snowflake.com/',
  },
  'Tableau / Power BI': {
    title: 'Data Visualization with Power BI & Tableau',
    provider: 'Microsoft Learn / Coursera',
    level: 'Beginner–Intermediate',
    duration: '14 hrs',
    cost: 'Free / Audit',
    url: 'https://learn.microsoft.com/en-us/training/powerplatform/power-bi',
  },
  'A/B Testing & Statistics': {
    title: 'A/B Testing & Causal Experimentation',
    provider: 'Udacity / Google',
    level: 'Intermediate',
    duration: '10 hrs',
    cost: 'Free',
    url: 'https://www.udacity.com/course/ab-testing--ud257',
  },
  'Product Strategy & Roadmapping': {
    title: 'Digital Product Management: Modern Fundamentals',
    provider: 'Coursera / University of Virginia',
    level: 'Intermediate',
    duration: '12 hrs',
    cost: 'Audit Free',
    url: 'https://www.coursera.org/learn/uva-darden-digital-product-management',
  },
  'Agile / Scrum': {
    title: 'Agile Project Management Certificate Track',
    provider: 'Google / Coursera',
    level: 'Beginner–Intermediate',
    duration: '18 hrs',
    cost: 'Audit Free',
    url: 'https://www.coursera.org/learn/agile-project-management',
  },
  'OKRs & KPIs': {
    title: 'Measure What Matters: OKRs & Product Analytics',
    provider: 'Atlassian Team Playbook / Coursera',
    level: 'Intermediate',
    duration: '6 hrs',
    cost: 'Free',
    url: 'https://www.atlassian.com/team-playbook',
  },
  'Financial Modeling & DCF': {
    title: 'Corporate Finance & DCF Valuation Foundations',
    provider: 'Corporate Finance Institute (CFI)',
    level: 'Intermediate',
    duration: '14 hrs',
    cost: 'Free Intro',
    url: 'https://corporatefinanceinstitute.com/courses/',
  },
  'FP&A & Variance Analysis': {
    title: 'Financial Planning & Analysis (FP&A) Monthly Close & Forecasting',
    provider: 'CFI / Wharton Coursera',
    level: 'Intermediate',
    duration: '12 hrs',
    cost: 'Audit Free',
    url: 'https://www.coursera.org/learn/wharton-finance-accounting',
  },
  'Google Analytics (GA4)': {
    title: 'Google Analytics 4 (GA4) Certification',
    provider: 'Google Skillshop',
    level: 'Beginner–Intermediate',
    duration: '6 hrs',
    cost: 'Free',
    url: 'https://skillshop.withgoogle.com/',
  },
  'SEO / SEM & Organic Growth': {
    title: 'SEO & Search Growth Academy',
    provider: 'HubSpot Academy / Google',
    level: 'Beginner–Intermediate',
    duration: '8 hrs',
    cost: 'Free',
    url: 'https://academy.hubspot.com/',
  },
};

export function recommendJobRoles(parsed, matchResult) {
  const resumeSkillSet = new Set((matchResult?.allResumeSkills || []).map((s) => s.canonical));
  const rawLower = String(parsed?.rawText || '').toLowerCase();
  const years = parsed?.totalYearsExperience || 0;

  const scored = ROLE_PROFILES.map((role) => {
    const matchedCore = role.coreSkills.filter((s) => resumeSkillSet.has(s));
    const missingCore = role.coreSkills.filter((s) => !resumeSkillSet.has(s));
    const matchedBonus = role.bonusSkills.filter((s) => resumeSkillSet.has(s));

    const coreRatio = matchedCore.length / Math.max(1, role.coreSkills.length);
    const bonusRatio = matchedBonus.length / Math.max(1, role.bonusSkills.length);
    const titleWords = role.title.toLowerCase().split(/[\s/]+/).filter((w) => w.length >= 4);
    const titleSignal = titleWords.some((w) => rawLower.includes(w)) ? 8 : 0;
    const expPenalty = years < role.minYears ? Math.min(10, (role.minYears - years) * 4) : 0;

    const fitScore = Math.max(
      18,
      Math.min(97, Math.round(coreRatio * 68 + bonusRatio * 20 + titleSignal + 10 - expPenalty)),
    );

    const levelLabel =
      years >= 5 ? 'Senior / Lead' : years >= 2 ? 'Mid-Level' : 'Entry / Associate';

    const reason =
      matchedCore.length > 0
        ? `Matches ${matchedCore.length}/${role.coreSkills.length} core skills (${matchedCore.slice(0, 4).join(', ')}).`
        : `Adjacent transferable skills (${matchedBonus.slice(0, 3).join(', ') || 'general experience'}).`;

    return {
      roleId: role.roleId,
      title: role.title,
      trackId: role.trackId,
      fitScore,
      levelLabel,
      summary: role.summary,
      matchedSkills: [...matchedCore, ...matchedBonus],
      missingSkills: missingCore,
      reason,
    };
  });

  scored.sort((a, b) => b.fitScore - a.fitScore);
  return scored.slice(0, 5);
}

export function recommendCoursesForGaps(missingSkills = [], trackId = 'software_dev') {
  const recommendations = [];
  const seenTitles = new Set();

  for (const gap of missingSkills) {
    const entry = COURSE_CATALOG[gap.skill];
    const course = entry || {
      title: `${gap.skill} — Applied Practitioner Track`,
      provider: 'Coursera / Official Documentation',
      level: 'Intermediate',
      duration: '10–15 hrs',
      cost: 'Free / Audit',
      url: `https://www.coursera.org/search?query=${encodeURIComponent(gap.skill)}`,
    };
    if (seenTitles.has(course.title)) continue;
    seenTitles.add(course.title);
    recommendations.push({
      skill: gap.skill,
      priority: gap.priority || 'Medium',
      category: gap.category || 'Core Competency',
      ...course,
    });
    if (recommendations.length >= 8) break;
  }

  // If the candidate has few or zero missing skills, add track-level specialization courses
  if (recommendations.length < 3) {
    const fallbackByTrack = {
      software_dev: ['System Design & Architecture', 'Kubernetes', 'Web Performance / Core Web Vitals'],
      cybersecurity: ['Application Security (OWASP)', 'IAM & Zero Trust', 'Compliance (SOC 2 / ISO 27001)'],
      data_analytics: ['NLP / LLMs', 'Apache Spark / Airflow', 'Deep Learning / PyTorch'],
      management: ['Product Strategy & Roadmapping', 'OKRs & KPIs', 'Agile / Scrum'],
      cloud_devops: ['Kubernetes', 'Terraform / IaC', 'Observability & Monitoring'],
      finance_consulting: ['Financial Modeling & DCF', 'FP&A & Variance Analysis', 'SQL'],
      growth_marketing: ['Google Analytics (GA4)', 'SEO / SEM & Organic Growth', 'A/B Testing & Statistics'],
    };

    for (const skill of fallbackByTrack[trackId] || fallbackByTrack.software_dev) {
      const course = COURSE_CATALOG[skill];
      if (!course || seenTitles.has(course.title)) continue;
      seenTitles.add(course.title);
      recommendations.push({
        skill,
        priority: 'Bonus',
        category: 'Career Upskilling',
        ...course,
      });
      if (recommendations.length >= 4) break;
    }
  }

  return recommendations;
}

const TRACK_SALARY_BASE = {
  software_dev: { base: 88000, perYear: 13500, cap: 235000 },
  cybersecurity: { base: 92000, perYear: 13000, cap: 225000 },
  data_analytics: { base: 86000, perYear: 13000, cap: 220000 },
  management: { base: 112000, perYear: 14500, cap: 265000 },
  cloud_devops: { base: 96000, perYear: 14000, cap: 240000 },
  finance_consulting: { base: 85000, perYear: 13500, cap: 230000 },
  growth_marketing: { base: 76000, perYear: 11500, cap: 195000 },
};

export function estimateCompensationBand(parsed, matchResult) {
  const trackId = matchResult?.track?.id || 'software_dev';
  const cfg = TRACK_SALARY_BASE[trackId] || TRACK_SALARY_BASE.software_dev;
  const years = Math.min(12, Math.max(0, parsed?.totalYearsExperience || 0));
  const fitFactor = 0.88 + ((matchResult?.overallFitScore || 65) / 100) * 0.24;

  const mid = Math.min(cfg.cap, Math.round((cfg.base + years * cfg.perYear) * fitFactor / 1000) * 1000);
  const minUsd = Math.round((mid * 0.87) / 1000) * 1000;
  const maxUsd = Math.round((mid * 1.15) / 1000) * 1000;
  const upsideUsd = Math.min(cfg.cap, Math.round((maxUsd * 1.07) / 1000) * 1000);

  const readinessTier =
    years >= 6 ? 'Staff / Principal' : years >= 3.5 ? 'Senior' : years >= 1.5 ? 'Mid-Level' : 'Entry / Junior';

  return {
    trackLabel: matchResult?.track?.label || 'Software Development',
    readinessTier,
    minUsd,
    medianUsd: mid,
    maxUsd,
    upsideWithGapClosureUsd: upsideUsd,
    note: 'Estimated US / global-remote market benchmark based on career track, experience years, and role-fit readiness.',
  };
}
