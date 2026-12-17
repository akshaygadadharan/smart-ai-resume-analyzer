// Domain taxonomies, synonym clusters, career-track rubrics, and NLP verb/cliché dictionaries.

export const CAREER_TRACKS = {
  software_dev: {
    id: 'software_dev',
    label: 'Software Development',
    description: 'Full-stack, backend, frontend, systems & API engineering roles',
    weights: { ats: 0.2, semantic: 0.3, skills: 0.25, impact: 0.15, experience: 0.1 },
    benchmarkRadar: {
      'Technical Depth': 88,
      'Quantified Impact': 84,
      'ATS Structure': 90,
      'Domain Alignment': 86,
      'Ownership & Scale': 82,
      'Clarity & Conciseness': 85,
    },
    priorityCategories: ['Languages', 'Backend & APIs', 'Frontend & UI', 'Databases', 'Cloud & DevOps'],
    recommendedCerts: ['AWS Certified Developer', 'CKAD', 'Azure Developer Associate'],
    trackSignals: ['architecture', 'microservices', 'latency', 'throughput', 'api', 'testing', 'ci/cd', 'scalability'],
  },
  cybersecurity: {
    id: 'cybersecurity',
    label: 'Cybersecurity & AppSec',
    description: 'SOC, AppSec, cloud security, penetration testing & GRC engineering',
    weights: { ats: 0.2, semantic: 0.28, skills: 0.27, impact: 0.15, experience: 0.1 },
    benchmarkRadar: {
      'Technical Depth': 87,
      'Quantified Impact': 82,
      'ATS Structure': 90,
      'Domain Alignment': 90,
      'Ownership & Scale': 80,
      'Clarity & Conciseness': 84,
    },
    priorityCategories: ['Cybersecurity', 'Cloud & DevOps', 'Backend & APIs', 'Languages'],
    recommendedCerts: ['CISSP', 'OSCP', 'Security+', 'CEH', 'CISM', 'AWS Security Specialty'],
    trackSignals: ['vulnerability', 'siem', 'soc', 'incident', 'owasp', 'zero trust', 'iam', 'compliance', 'threat'],
  },
  data_analytics: {
    id: 'data_analytics',
    label: 'Data Analytics & AI',
    description: 'Data science, ML engineering, BI analytics & data pipelines',
    weights: { ats: 0.18, semantic: 0.3, skills: 0.27, impact: 0.15, experience: 0.1 },
    benchmarkRadar: {
      'Technical Depth': 88,
      'Quantified Impact': 88,
      'ATS Structure': 88,
      'Domain Alignment': 86,
      'Ownership & Scale': 78,
      'Clarity & Conciseness': 85,
    },
    priorityCategories: ['Data & AI', 'Databases', 'Languages', 'Cloud & DevOps'],
    recommendedCerts: ['Google Data Analytics', 'AWS Machine Learning Specialty', 'Databricks Certified'],
    trackSignals: ['pipeline', 'etl', 'model', 'accuracy', 'a/b test', 'forecasting', 'sql', 'dashboard', 'kpi'],
  },
  management: {
    id: 'management',
    label: 'Product & Engineering Management',
    description: 'Engineering Manager, Product Manager, Tech Lead & Program Delivery',
    weights: { ats: 0.18, semantic: 0.27, skills: 0.2, impact: 0.23, experience: 0.12 },
    benchmarkRadar: {
      'Technical Depth': 75,
      'Quantified Impact': 92,
      'ATS Structure': 90,
      'Domain Alignment': 85,
      'Ownership & Scale': 92,
      'Clarity & Conciseness': 88,
    },
    priorityCategories: ['Management & Process', 'Soft & Leadership', 'Data & AI', 'Cloud & DevOps'],
    recommendedCerts: ['PMP', 'CSM', 'PSPO', 'SAFe Agilist'],
    trackSignals: ['roadmap', 'stakeholder', 'cross-functional', 'okr', 'kpi', 'retention', 'revenue', 'mentored', 'led'],
  },
  cloud_devops: {
    id: 'cloud_devops',
    label: 'Cloud, SRE & DevOps',
    description: 'Infrastructure automation, Kubernetes, observability & reliability engineering',
    weights: { ats: 0.2, semantic: 0.28, skills: 0.27, impact: 0.15, experience: 0.1 },
    benchmarkRadar: {
      'Technical Depth': 89,
      'Quantified Impact': 86,
      'ATS Structure': 90,
      'Domain Alignment': 88,
      'Ownership & Scale': 86,
      'Clarity & Conciseness': 83,
    },
    priorityCategories: ['Cloud & DevOps', 'Databases', 'Cybersecurity', 'Languages'],
    recommendedCerts: ['CKA', 'AWS Solutions Architect', 'Terraform Associate', 'GCP Professional Cloud Architect'],
    trackSignals: ['sla', 'slo', 'uptime', 'terraform', 'kubernetes', 'observability', 'prometheus', 'incident', 'deployment'],
  },
  finance_consulting: {
    id: 'finance_consulting',
    label: 'Finance, Consulting & Business Ops',
    description: 'FP&A, financial modeling, strategy consulting, valuation & corporate operations',
    weights: { ats: 0.2, semantic: 0.28, skills: 0.22, impact: 0.2, experience: 0.1 },
    benchmarkRadar: {
      'Technical Depth': 82,
      'Quantified Impact': 92,
      'ATS Structure': 90,
      'Domain Alignment': 86,
      'Ownership & Scale': 85,
      'Clarity & Conciseness': 89,
    },
    priorityCategories: ['Finance & Strategy', 'Data & AI', 'Management & Process'],
    recommendedCerts: ['CFA', 'CPA', 'FMVA', 'Six Sigma Green Belt'],
    trackSignals: ['ebitda', 'dcf', 'valuation', 'fp&a', 'forecast', 'margin', 'p&l', 'due diligence', 'revenue'],
  },
  growth_marketing: {
    id: 'growth_marketing',
    label: 'Marketing, Growth & Revenue',
    description: 'Performance marketing, SEO/SEM, lifecycle CRM, product marketing & B2B growth',
    weights: { ats: 0.2, semantic: 0.28, skills: 0.22, impact: 0.2, experience: 0.1 },
    benchmarkRadar: {
      'Technical Depth': 78,
      'Quantified Impact': 92,
      'ATS Structure': 88,
      'Domain Alignment': 86,
      'Ownership & Scale': 84,
      'Clarity & Conciseness': 90,
    },
    priorityCategories: ['Marketing & Growth', 'Data & AI', 'Management & Process'],
    recommendedCerts: ['Google Analytics IQ', 'HubSpot Inbound', 'Meta Blueprint'],
    trackSignals: ['cac', 'ltv', 'roas', 'pipeline', 'conversion', 'seo', 'campaign', 'retention', 'funnel'],
  },
};

export const SKILL_CLUSTERS = [
  // Languages
  { canonical: 'JavaScript', category: 'Languages', aliases: ['javascript', 'js', 'es6', 'ecmascript'] },
  { canonical: 'TypeScript', category: 'Languages', aliases: ['typescript', 'ts'] },
  { canonical: 'Python', category: 'Languages', aliases: ['python', 'py', 'python3'] },
  { canonical: 'Java', category: 'Languages', aliases: ['java', 'jdk', 'jvm'] },
  { canonical: 'Go', category: 'Languages', aliases: ['golang', 'go lang', 'go'] },
  { canonical: 'Rust', category: 'Languages', aliases: ['rust', 'rustlang'] },
  { canonical: 'C++', category: 'Languages', aliases: ['c++', 'cpp'] },
  { canonical: 'C#', category: 'Languages', aliases: ['c#', 'csharp', '.net', 'dotnet'] },
  { canonical: 'SQL', category: 'Databases', aliases: ['sql', 't-sql', 'pl/sql', 'structured query language'] },
  { canonical: 'R', category: 'Data & AI', aliases: ['R', 'r programming', 'rstudio'] },
  { canonical: 'Bash / Shell', category: 'Languages', aliases: ['bash', 'shell scripting', 'zsh', 'powershell'] },

  // Frontend & UI
  { canonical: 'React', category: 'Frontend & UI', aliases: ['react', 'reactjs', 'react.js', 'react 18', 'react 19'] },
  { canonical: 'Next.js', category: 'Frontend & UI', aliases: ['next.js', 'nextjs', 'next js'] },
  { canonical: 'Vue.js', category: 'Frontend & UI', aliases: ['vue', 'vue.js', 'vuejs', 'nuxt'] },
  { canonical: 'Angular', category: 'Frontend & UI', aliases: ['angular', 'angularjs'] },
  { canonical: 'HTML / CSS', category: 'Frontend & UI', aliases: ['html', 'html5', 'css', 'css3', 'sass', 'scss'] },
  { canonical: 'Tailwind CSS', category: 'Frontend & UI', aliases: ['tailwind', 'tailwindcss', 'tailwind css'] },
  { canonical: 'Redux / State Management', category: 'Frontend & UI', aliases: ['redux', 'zustand', 'mobx', 'context api'] },
  { canonical: 'Accessibility (WCAG / a11y)', category: 'Frontend & UI', aliases: ['wcag', 'a11y', 'accessibility', 'aria'] },
  { canonical: 'Web Performance / Core Web Vitals', category: 'Frontend & UI', aliases: ['core web vitals', 'lcp', 'web performance', 'lighthouse'] },

  // Backend & APIs
  { canonical: 'Node.js', category: 'Backend & APIs', aliases: ['node.js', 'nodejs', 'node js'] },
  { canonical: 'Express.js', category: 'Backend & APIs', aliases: ['express', 'express.js', 'expressjs'] },
  { canonical: 'FastAPI', category: 'Backend & APIs', aliases: ['fastapi', 'fast api'] },
  { canonical: 'Django', category: 'Backend & APIs', aliases: ['django', 'drf', 'django rest framework'] },
  { canonical: 'Spring Boot', category: 'Backend & APIs', aliases: ['spring boot', 'spring', 'spring framework'] },
  { canonical: 'REST APIs', category: 'Backend & APIs', aliases: ['rest', 'restful', 'rest api', 'rest apis', 'openapi', 'swagger'] },
  { canonical: 'GraphQL', category: 'Backend & APIs', aliases: ['graphql', 'apollo'] },
  { canonical: 'gRPC / Protobuf', category: 'Backend & APIs', aliases: ['grpc', 'protobuf', 'protocol buffers'] },
  { canonical: 'Microservices', category: 'Backend & APIs', aliases: ['microservices', 'micro-services', 'distributed systems', 'event-driven'] },
  { canonical: 'Kafka / Message Queues', category: 'Backend & APIs', aliases: ['kafka', 'rabbitmq', 'sqs', 'message queue', 'pubsub'] },
  { canonical: 'Automated Testing', category: 'Backend & APIs', aliases: ['jest', 'vitest', 'pytest', 'playwright', 'cypress', 'unit testing', 'e2e testing', 'tdd'] },

  // Databases
  { canonical: 'PostgreSQL', category: 'Databases', aliases: ['postgresql', 'postgres', 'psql'] },
  { canonical: 'MySQL', category: 'Databases', aliases: ['mysql', 'mariadb'] },
  { canonical: 'MongoDB', category: 'Databases', aliases: ['mongodb', 'mongo', 'nosql'] },
  { canonical: 'Redis', category: 'Databases', aliases: ['redis', 'in-memory cache', 'elasticache'] },
  { canonical: 'Snowflake / Data Warehouse', category: 'Databases', aliases: ['snowflake', 'bigquery', 'redshift', 'data warehouse'] },
  { canonical: 'Elasticsearch', category: 'Databases', aliases: ['elasticsearch', 'opensearch', 'elk'] },

  // Cloud & DevOps
  { canonical: 'AWS', category: 'Cloud & DevOps', aliases: ['aws', 'amazon web services', 'ec2', 's3', 'lambda', 'ecs', 'eks'] },
  { canonical: 'Google Cloud (GCP)', category: 'Cloud & DevOps', aliases: ['gcp', 'google cloud', 'cloud run', 'gke'] },
  { canonical: 'Azure', category: 'Cloud & DevOps', aliases: ['azure', 'microsoft azure', 'aks'] },
  { canonical: 'Docker', category: 'Cloud & DevOps', aliases: ['docker', 'containerization', 'containers'] },
  { canonical: 'Kubernetes', category: 'Cloud & DevOps', aliases: ['kubernetes', 'k8s', 'helm'] },
  { canonical: 'Terraform / IaC', category: 'Cloud & DevOps', aliases: ['terraform', 'iac', 'infrastructure as code', 'cloudformation', 'pulumi'] },
  { canonical: 'CI/CD', category: 'Cloud & DevOps', aliases: ['ci/cd', 'cicd', 'github actions', 'jenkins', 'gitlab ci', 'circleci'] },
  { canonical: 'Linux', category: 'Cloud & DevOps', aliases: ['linux', 'ubuntu', 'rhel', 'unix'] },
  { canonical: 'Observability & Monitoring', category: 'Cloud & DevOps', aliases: ['prometheus', 'grafana', 'datadog', 'opentelemetry', 'observability', 'splunk'] },
  { canonical: 'Git / GitHub', category: 'Cloud & DevOps', aliases: ['git', 'github', 'gitlab', 'version control'] },

  // Data & AI
  { canonical: 'Machine Learning', category: 'Data & AI', aliases: ['machine learning', 'ml', 'scikit-learn', 'sklearn', 'xgboost'] },
  { canonical: 'Deep Learning / PyTorch', category: 'Data & AI', aliases: ['deep learning', 'pytorch', 'tensorflow', 'keras', 'neural networks'] },
  { canonical: 'NLP / LLMs', category: 'Data & AI', aliases: ['nlp', 'natural language processing', 'llm', 'llms', 'rag', 'generative ai', 'langchain', 'openai'] },
  { canonical: 'Pandas / NumPy', category: 'Data & AI', aliases: ['pandas', 'numpy', 'scipy'] },
  { canonical: 'Apache Spark / Airflow', category: 'Data & AI', aliases: ['spark', 'pyspark', 'airflow', 'etl', 'elt', 'dbt'] },
  { canonical: 'Tableau / Power BI', category: 'Data & AI', aliases: ['tableau', 'power bi', 'powerbi', 'looker', 'data visualization'] },
  { canonical: 'A/B Testing & Statistics', category: 'Data & AI', aliases: ['a/b testing', 'ab testing', 'hypothesis testing', 'statistical modeling', 'regression'] },

  // Cybersecurity
  { canonical: 'SIEM / Log Analysis', category: 'Cybersecurity', aliases: ['siem', 'splunk', 'sentinel', 'qradar', 'log analysis'] },
  { canonical: 'Incident Response', category: 'Cybersecurity', aliases: ['incident response', 'dfir', 'forensics', 'triage', 'soc'] },
  { canonical: 'Vulnerability Management', category: 'Cybersecurity', aliases: ['vulnerability management', 'nessus', 'qualys', 'cve', 'cvss', 'remediation'] },
  { canonical: 'Penetration Testing', category: 'Cybersecurity', aliases: ['penetration testing', 'pentesting', 'burp suite', 'metasploit', 'nmap', 'red team'] },
  { canonical: 'Application Security (OWASP)', category: 'Cybersecurity', aliases: ['owasp', 'appsec', 'sast', 'dast', 'threat modeling', 'code review'] },
  { canonical: 'IAM & Zero Trust', category: 'Cybersecurity', aliases: ['iam', 'identity and access management', 'oauth', 'oidc', 'saml', 'zero trust', 'rbac'] },
  { canonical: 'Compliance (SOC 2 / ISO 27001)', category: 'Cybersecurity', aliases: ['soc 2', 'soc2', 'iso 27001', 'nist', 'gdpr', 'hipaa', 'pci-dss'] },
  { canonical: 'Network Security', category: 'Cybersecurity', aliases: ['firewall', 'ids', 'ips', 'wireshark', 'tcp/ip', 'vpn', 'tls', 'ssl'] },

  // Management & Process
  { canonical: 'Product Strategy & Roadmapping', category: 'Management & Process', aliases: ['roadmap', 'roadmapping', 'product strategy', 'prd', 'product discovery'] },
  { canonical: 'Agile / Scrum', category: 'Management & Process', aliases: ['agile', 'scrum', 'kanban', 'sprint planning', 'jira'] },
  { canonical: 'OKRs & KPIs', category: 'Management & Process', aliases: ['okr', 'okrs', 'kpi', 'kpis', 'metrics', 'north star'] },
  { canonical: 'Stakeholder Management', category: 'Management & Process', aliases: ['stakeholder management', 'stakeholders', 'executive communication', 'cross-functional'] },
  { canonical: 'People Leadership & Mentoring', category: 'Soft & Leadership', aliases: ['mentoring', 'mentored', 'coaching', 'hiring', 'performance reviews', 'team lead'] },
  { canonical: 'Budget & Vendor Management', category: 'Management & Process', aliases: ['budget', 'p&l', 'vendor management', 'procurement', 'forecasting'] },
  { canonical: 'System Design & Architecture', category: 'Backend & APIs', aliases: ['system design', 'architecture', 'high availability', 'fault tolerance'] },

  // Finance & Strategy
  { canonical: 'Financial Modeling & DCF', category: 'Finance & Strategy', aliases: ['financial modeling', 'dcf', 'valuation', 'three-statement model', 'lbo'] },
  { canonical: 'FP&A & Variance Analysis', category: 'Finance & Strategy', aliases: ['fp&a', 'variance analysis', 'budgeting', 'cash flow', 'ebitda'] },
  { canonical: 'Excel / VBA & Macros', category: 'Finance & Strategy', aliases: ['excel', 'vba', 'pivot tables', 'power query', 'financial spreadsheets'] },
  { canonical: 'Due Diligence & M&A', category: 'Finance & Strategy', aliases: ['due diligence', 'm&a', 'mergers and acquisitions', 'deal modeling'] },
  { canonical: 'SAP / NetSuite / ERP', category: 'Finance & Strategy', aliases: ['sap', 'netsuite', 'erp', 'oracle financials', 'workday'] },

  // Marketing & Growth
  { canonical: 'SEO / SEM & Organic Growth', category: 'Marketing & Growth', aliases: ['seo', 'sem', 'search engine optimization', 'ahrefs', 'semrush'] },
  { canonical: 'Google Analytics (GA4)', category: 'Marketing & Growth', aliases: ['google analytics', 'ga4', 'mixpanel', 'amplitude', 'attribution'] },
  { canonical: 'CRM & Lifecycle (HubSpot / Salesforce)', category: 'Marketing & Growth', aliases: ['hubspot', 'salesforce', 'marketo', 'lifecycle marketing', 'crm', 'email automation'] },
  { canonical: 'Paid Acquisition & ROAS', category: 'Marketing & Growth', aliases: ['paid acquisition', 'google ads', 'meta ads', 'roas', 'cac', 'ppc'] },
  { canonical: 'Conversion Rate Optimization (CRO)', category: 'Marketing & Growth', aliases: ['cro', 'conversion rate optimization', 'landing page optimization', 'funnel optimization'] },

  // Non-Technical & Interpersonal Soft Skills
  { canonical: 'Communication & Presentation', category: 'Soft & Leadership', aliases: ['communication', 'presentations', 'public speaking', 'written communication', 'documentation', 'technical writing'] },
  { canonical: 'Problem Solving & Critical Thinking', category: 'Soft & Leadership', aliases: ['problem solving', 'problem-solving', 'critical thinking', 'troubleshooting', 'root cause analysis', 'analytical thinking'] },
  { canonical: 'Team Collaboration', category: 'Soft & Leadership', aliases: ['collaboration', 'collaborated', 'teamwork', 'team player', 'partnered', 'pair programming'] },
  { canonical: 'Time Management & Prioritization', category: 'Soft & Leadership', aliases: ['time management', 'prioritization', 'multitasking', 'deadline', 'ownership'] },
  { canonical: 'Negotiation & Client Advisory', category: 'Soft & Leadership', aliases: ['negotiation', 'client management', 'client facing', 'advisory', 'conflict resolution'] },
];

export const NON_TECHNICAL_CATEGORIES = new Set([
  'Soft & Leadership',
  'Management & Process',
]);

export function classifySkillKind(category = '') {
  return NON_TECHNICAL_CATEGORIES.has(category) ? 'non_technical' : 'technical';
}

export const STRONG_ACTION_VERBS = new Set([
  'accelerated', 'architected', 'automated', 'built', 'championed', 'consolidated',
  'converted', 'created', 'cut', 'decreased', 'delivered', 'deployed', 'designed',
  'developed', 'devised', 'directed', 'drove', 'eliminated', 'enabled', 'engineered',
  'enhanced', 'established', 'evaluated', 'executed', 'expanded', 'expedited',
  'forged', 'formulated', 'founded', 'generated', 'governed', 'grew', 'hardened',
  'headed', 'identified', 'implemented', 'improved', 'increased', 'initiated',
  'innovated', 'integrated', 'investigated', 'launched', 'led', 'lowered',
  'maximized', 'mentored', 'migrated', 'minimized', 'mitigated', 'modernized',
  'monitored', 'negotiated', 'optimized', 'orchestrated', 'outperformed', 'overhauled',
  'owned', 'partnered', 'patented', 'piloted', 'pioneered', 'predicted', 'prevented',
  'prioritized', 'produced', 'programmed', 'proposed', 'prototyped', 'quantified',
  're-architected', 'rebuilt', 'reconciled', 'recovered', 'redesigned', 'reduced',
  'refactored', 'remediated', 'reorganized', 'replaced', 'resolved', 'restructured',
  'revamped', 'saved', 'scaled', 'secured', 'shipped', 'simplified', 'solved',
  'spearheaded', 'standardized', 'streamlined', 'strengthened', 'structured',
  'supervised', 'surpassed', 'transformed', 'triaged', 'unified', 'upgraded',
  'validated', 'verified', 'visualized',
]);

export const WEAK_PHRASES = [
  'responsible for',
  'worked on',
  'helped with',
  'helped to',
  'assisted in',
  'assisted with',
  'duties included',
  'tasked with',
  'participated in',
  'involved in',
  'dealt with',
  'handled',
  'tried to',
  'various',
  'etc.',
];

export const CLICHE_WORDS = [
  'synergy',
  'hardworking',
  'hard-working',
  'team player',
  'go-getter',
  'detail-oriented',
  'self-starter',
  'think outside the box',
  'results-driven',
  'dynamic',
  'rockstar',
  'ninja',
  'guru',
  'proven track record',
];

export const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
  'by', 'from', 'as', 'is', 'was', 'are', 'were', 'be', 'been', 'being', 'have', 'has',
  'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might',
  'must', 'can', 'this', 'that', 'these', 'those', 'it', 'its', 'we', 'our', 'you',
  'your', 'they', 'their', 'such', 'into', 'over', 'under', 'about', 'using', 'via',
  'including', 'across', 'through', 'within', 'strong', 'experience', 'years', 'year',
  'work', 'working', 'role', 'team', 'ability', 'skills', 'knowledge', 'looking',
  'seeking', 'required', 'preferred', 'plus', 'good', 'great', 'high', 'well',
]);

export function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildSkillMatcher(alias, flags = 'i') {
  const escaped = escapeRegex(alias);
  // Single-letter lowercase 'r' / uppercase 'R' must match case-sensitively to avoid prose false positives.
  const isSingleChar = alias.length === 1;
  const effectiveFlags = isSingleChar ? flags.replace(/i/g, '') : flags;
  const pattern = `(?<=^|[^a-z0-9+#.-]|(?<!\\w)\\.)${escaped}(?=$|[^a-z0-9+#.-]|\\.(?!\\w))`;
  return new RegExp(pattern, effectiveFlags);
}

export const COMPILED_SKILL_CLUSTERS = SKILL_CLUSTERS.map((cluster) => ({
  ...cluster,
  matchers: cluster.aliases.map((alias) => buildSkillMatcher(alias, 'i')),
  globalMatchers: cluster.aliases.map((alias) => buildSkillMatcher(alias, 'ig')),
}));
