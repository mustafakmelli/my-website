/** The notes a visitor finds in each room of the house, in the order of the walk. */
export const notes = [
  {
    room: 'the courtyard',
    title: 'Come in',
    text: 'The part people see matters too. I build web and mobile apps that are this easy to walk into.',
    tools: ['React Native', 'Next.js', 'TypeScript'],
  },
  {
    room: 'the pool',
    title: 'Go on, touch the water',
    text: 'One touch reaches every side of the pool. I build systems that work this way: something happens once, and every part that needs to know hears about it.',
    tools: ['Kafka', 'EventBridge'],
  },
  {
    room: 'the kitchen',
    title: 'Guests are coming',
    text: 'Cups wait in a queue. When it grows, more pots go on the fire, and later they leave again. My services grow and shrink the same way.',
    tools: ['AWS', 'Docker', 'Kubernetes'],
    action: { name: 'order', label: 'Pour 8 more cups' },
  },
  {
    room: 'the pantry',
    title: 'Every jar has its place',
    text: 'Anyone in the family can find the olives. I design databases and APIs with the same care.',
    tools: ['PostgreSQL', 'Ruby on Rails', 'Node.js', '.NET', 'Go'],
    action: { name: 'find', label: 'Find a jar' },
  },
  {
    room: 'the guest room',
    title: 'Let an agent play',
    text: 'A small agent checks each move it can make and picks one. The AI agents I built at work cut manual support by 70%.',
    tools: ['Bedrock AgentCore', 'LangGraph', 'MCP', 'RAG', 'Python'],
    action: { name: 'roll', label: 'Roll the dice' },
  },
  {
    room: 'the loom',
    title: 'Pattern first',
    text: 'Damask cloth is named after Damascus, and its pattern comes before the weaving. I build with AI the same way: first the spec, then the code.',
    tools: ['Spec-driven development'],
    game: true,
  },
  {
    room: 'the glass room',
    title: 'Change it once',
    text: 'All five windows use the same pieces of glass. I built a shared React library that way: change a part once, and every page follows.',
    tools: ['React', 'Storybook', 'Testing Library'],
    action: { name: 'glass', label: 'Change the glass' },
  },
  {
    room: 'the roof',
    title: 'Clap, and they come back',
    text: 'No pigeon is in charge, but the flock always finds its shape again. I build systems that recover the same way.',
    tools: ['Terraform', 'Datadog'],
    action: { name: 'clap', label: 'Clap' },
  },
];
