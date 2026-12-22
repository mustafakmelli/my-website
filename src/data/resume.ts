/** The parts of the animated system on the home page, in the order they appear while scrolling. */
export const parts = [
  {
    view: 'apps',
    label: 'Apps',
    title: 'It starts in an app',
    text: 'Every tap sends an event into the system.',
    tools: ['React', 'React Native', 'TypeScript'],
  },
  {
    view: 'api',
    label: 'API',
    title: 'One way in',
    text: 'The API checks each event and passes it on.',
    tools: ['Ruby on Rails', 'Node.js', '.NET'],
  },
  {
    view: 'queue',
    label: 'Queue',
    title: 'Nothing gets lost',
    text: 'In a rush, work waits in line until a service is free.',
    tools: ['Kafka', 'EventBridge'],
  },
  {
    view: 'services',
    label: 'Services',
    title: 'It grows and heals itself',
    text: 'Send a burst and more services start. Break one and it comes back.',
    tools: ['Go', 'Python', 'Docker', 'Kubernetes', 'Terraform'],
  },
  {
    view: 'agent',
    label: 'AI agent',
    title: 'An agent takes the questions',
    text: 'I built workflows like this at SEEK. They cut manual support by 70%.',
    tools: ['Bedrock AgentCore', 'LangChain', 'LangGraph', 'MCP', 'RAG'],
  },
  {
    view: 'store',
    label: 'Database',
    title: 'Stored and watched',
    text: 'Results are saved, and monitoring shows when something is off.',
    tools: ['PostgreSQL', 'AWS', 'Datadog'],
  },
];

export const experience = [
  {
    role: 'Software Engineer',
    company: 'SEEK',
    place: 'Kuala Lumpur',
    dates: '2025 to now',
    text: 'Rails services, event-driven systems on AWS, and AI agents that take over repetitive work.',
  },
  {
    role: 'Software Engineer',
    company: 'Averroes.ai',
    place: 'California',
    dates: '2023 to 2025',
    text: 'Image-processing services in Node.js, .NET and Go for an AI visual inspection platform.',
  },
  {
    role: 'Frontend Engineer',
    company: 'Ecomundo',
    place: 'France',
    dates: '2022 to 2023',
    text: 'A shared React library and a move to micro-frontends.',
  },
  {
    role: 'Frontend Developer',
    company: 'Unifi Solutions',
    place: 'Canada',
    dates: '2021 to 2022',
    text: 'Online ordering for a café and an app for controlling home devices.',
  },
];

export const certifications = [
  { name: 'AWS Certified AI Practitioner', year: '2026' },
  { name: 'AWS Certified Developer, Associate', year: '2026' },
];
