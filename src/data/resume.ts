export const work = [
  {
    title: 'An agent that keeps Jira moving',
    where: 'SEEK',
    text: 'Orchestrates Jira work and fills in ticket descriptions on its own. Written in Python with Amazon Bedrock AgentCore, Strands Agents and LangChain.',
  },
  {
    title: 'Event-driven services on AWS',
    where: 'SEEK',
    text: 'Ruby on Rails backends on PostgreSQL, connected through EventBridge and S3, provisioned with Terraform and watched in Datadog.',
  },
  {
    title: 'AI visual inspection platform',
    where: 'Averroes.ai',
    text: 'Node.js image-processing services, microservices in .NET and Go, and Kafka queues behind a SaaS product that finds defects.',
  },
  {
    title: 'Micro-frontend migration',
    where: 'Ecomundo',
    text: 'Split one product into independently built modules, with a shared React component library documented in Storybook.',
  },
];

export const stack = [
  {
    area: 'Backend',
    main: ['Node.js', 'TypeScript', 'Ruby on Rails', 'PostgreSQL', 'Kafka', 'Microservices', 'Go', '.NET', 'Python'],
    familiar: ['NestJS', 'GraphQL', 'PHP'],
  },
  {
    area: 'AI',
    main: ['Amazon Bedrock AgentCore', 'Strands Agents', 'LangChain', 'LangGraph', 'RAG', 'MCP', 'Prompt engineering'],
    familiar: [],
  },
  {
    area: 'Cloud',
    main: ['AWS', 'Terraform', 'Docker', 'Kubernetes', 'Datadog'],
    familiar: ['Azure'],
  },
  {
    area: 'Web and mobile',
    main: ['React', 'React Native'],
    familiar: ['Next.js', 'React Query', 'Redux Toolkit', 'MUI', 'Gatsby', 'Astro', 'Tailwind CSS'],
  },
];

export const experience = [
  {
    role: 'Software Engineer',
    company: 'SEEK',
    place: 'Kuala Lumpur, Malaysia',
    dates: 'Mar 2025 to now',
    points: [
      'Built AI-powered workflows that triage and respond to partner integration inquiries, cutting manual support effort by 70%.',
      'Built an AI agent that orchestrates Jira work and adds content to ticket descriptions automatically.',
      'Build Ruby on Rails services backed by PostgreSQL, and contribute to React and React Native applications.',
      'Work on scalable, event-driven systems with EventBridge, S3 and other AWS services, managed in Terraform.',
      'Improved monitoring in Datadog, giving the team better reliability, performance and visibility during incidents.',
      'Deliver features end to end with web, mobile, backend and product teams.',
    ],
    tools:
      'Ruby on Rails, PostgreSQL, TypeScript, AWS, Terraform, Datadog, React, React Native, Gatsby, Python, Amazon Bedrock AgentCore, Strands Agents, LangChain, Cursor Automations',
  },
  {
    role: 'Software Engineer',
    company: 'Averroes.ai',
    place: 'California, USA',
    dates: 'May 2023 to Mar 2025',
    points: [
      'Built Node.js image-processing services for an AI-powered visual inspection SaaS platform.',
      'Developed and maintained .NET and Go microservices with the backend team.',
      'Introduced Kafka for message queuing and processing, improving data flow and reliability.',
      'Built the visual inspection application, improving defect detection accuracy and shortening inspections.',
      'Created and maintained UI libraries shared across projects.',
      'Used Azure services to improve infrastructure and deployment.',
    ],
    tools:
      'Node.js, TypeScript, Go, .NET, Kafka, Azure, Docker, Kubernetes, Next.js, React Native, React Query, Redux Toolkit, MUI, React Testing Library, Cypress',
  },
  {
    role: 'Frontend Engineer',
    company: 'Ecomundo',
    place: 'France',
    dates: 'Feb 2022 to May 2023',
    points: [
      'Developed a React library of shared components and hooks, documented in Storybook and tested with React Testing Library.',
      'Migrated the product to a micro-frontend architecture, with packages shared across every application module.',
    ],
    tools: 'React, MUI, React Query, Recoil, Nx, Webpack, React Testing Library, Storybook',
  },
  {
    role: 'Frontend Developer',
    company: 'Unifi Solutions',
    place: 'Canada',
    dates: 'Aug 2021 to Feb 2022',
    points: [
      'Improved the interface of an online ordering system for a Canadian café, raising customer satisfaction.',
      'Made a home automation app faster and more reliable for controlling devices.',
    ],
    tools: 'React, Redux Toolkit, Socket.io',
  },
];

export const certifications = [
  { name: 'AWS Certified AI Practitioner', dates: 'Oct 2026 to Oct 2029' },
  { name: 'AWS Certified Developer, Associate', dates: 'Aug 2026 to Aug 2029' },
  { name: 'AWS Cloud Practitioner Essentials', dates: 'Oct 2024' },
];

export const volunteering = [
  {
    role: 'Frontend Developer, TEDx Alqasaa',
    year: '2024',
    text: 'Developed the website and a dashboard application.',
  },
  { role: 'Voice Over, Light Initiative', year: '2020', text: 'Recorded audio for blind students.' },
  { role: 'Tutor, RBCS Team', year: '2018', text: 'Ran training workshops for university students.' },
];

/** Agent ids and output paths as documented in the Nymor readme. */
export const nymorAgents = [
  { id: 'claude', name: 'Claude Code', output: 'CLAUDE.md', on: true },
  { id: 'cursor', name: 'Cursor', output: '.cursor/rules/', on: true },
  { id: 'copilot', name: 'GitHub Copilot', output: '.github/instructions/', on: true },
  { id: 'kiro', name: 'Kiro', output: '.kiro/steering/', on: false },
  { id: 'gemini', name: 'Gemini CLI', output: 'GEMINI.md', on: false },
  { id: 'windsurf', name: 'Windsurf', output: '.windsurf/rules/', on: false },
];
