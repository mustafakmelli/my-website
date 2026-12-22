/** The notes a visitor finds in each room of the house, in the order of the walk. */
export const notes = [
  {
    page: 2,
    title: 'Come in',
    text: 'The part people see matters too. I build web and mobile apps that are this easy to walk into.',
    tools: ['React', 'React Native', 'TypeScript'],
  },
  {
    page: 3,
    title: 'Go on, touch the water',
    text: 'One touch reaches every side of the pool. I build systems that work this way: something happens once, and every part that needs to know hears about it.',
    tools: ['Kafka', 'EventBridge'],
  },
  {
    page: 4.4,
    title: 'Every jar has its place',
    text: 'Anyone in the family can find the olives. I design databases and APIs with the same care.',
    tools: ['PostgreSQL', 'Ruby on Rails', 'Node.js', '.NET', 'Go'],
    action: { name: 'find', label: 'Find a jar' },
  },
  {
    page: 5.7,
    title: 'Let an agent play',
    text: 'A small agent checks each move it can make and picks one. The AI agents I built at work cut manual support by 70%.',
    tools: ['Bedrock AgentCore', 'LangGraph', 'MCP', 'RAG', 'Python'],
    action: { name: 'roll', label: 'Roll the dice' },
  },
  {
    page: 7,
    title: 'Pattern first',
    text: 'Damask cloth is named after Damascus, and its pattern comes before the weaving. I build with AI the same way: first the spec, then the code. I spoke about it at the Syria Tech Meetup.',
    tools: ['Spec-driven development'],
    game: true,
  },
  {
    page: 8.6,
    title: 'Clap, and they come back',
    text: 'No pigeon is in charge, but the flock always finds its shape again. I build systems that recover the same way.',
    tools: ['Docker', 'Kubernetes', 'Terraform', 'Datadog'],
    action: { name: 'clap', label: 'Clap' },
  },
];
