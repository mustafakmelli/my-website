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
    title: 'No guests, no fire',
    text: 'When guests come, coffee pots appear. When they leave, the fire goes out. I build serverless systems that work the same way, so nothing runs when nobody needs it.',
    tools: ['AWS Lambda', 'API Gateway', 'DynamoDB'],
    action: { name: 'order', label: '8 guests arrive' },
  },
  {
    room: 'the pantry',
    title: 'Every jar has its place',
    text: 'Nobody opens 24 jars to find the olives. I design databases the same way: with the right index, the answer is found straight away.',
    tools: ['PostgreSQL', 'data modelling', 'indexing'],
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
    text: 'All five windows share the same colours. I built a React component library that works the same way: change a colour once, and every app that uses it follows.',
    tools: ['Design tokens', 'reusable components', 'Storybook'],
    action: { name: 'glass', label: 'Change the glass' },
  },
  {
    room: 'the roof',
    title: 'Clap, and they come back',
    text: 'A loud noise scatters the pigeons, but the flock always comes back together. I build systems that do the same, and from up here I can see when something goes wrong.',
    tools: ['Docker', 'AWS ECS', 'CloudWatch', 'Datadog'],
    action: { name: 'clap', label: 'Clap' },
  },
];
