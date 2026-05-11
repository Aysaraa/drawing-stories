/**
 * Static demo content for the homepage Live Demo Strip.
 * No API call required — content is pre-generated and stored here.
 */

export interface DemoDrawing {
  id: string
  age: number
  thumbnailEmoji: string // placeholder visual until real drawings available
  thumbnailBg: string
  story: string
  report: {
    observations: string[]
    conversationStarters: string[]
  }
}

export const DEMO_DRAWINGS: DemoDrawing[] = [
  {
    id: 'demo-4',
    age: 4,
    thumbnailEmoji: '☀️',
    thumbnailBg: 'bg-yellow-100',
    story: `Sunny the little star had the brightest smile in all the sky. One morning, Sunny noticed a tiny cloud crying all alone. "What's wrong?" Sunny asked with a warm glow. "I can't make rainbows by myself," the cloud sniffled. Sunny beamed so brightly that the cloud's tears turned into the most beautiful rainbow anyone had ever seen. They cheered together, swirling and dancing across the sky, the best of friends from that day on.`,
    report: {
      observations: [
        'Uses bright, warm colours — yellows and oranges dominate the drawing, suggesting an energetic, optimistic mood.',
        'A large circular sun figure is central and clearly the main character, showing strong sense of self and confidence.',
        'Generous use of space across the page indicates comfort with self-expression at this age.',
      ],
      conversationStarters: [
        'Tell me about the big circle — what is it feeling today?',
        'If your drawing could make a sound, what would it be?',
        'What is the happiest part of this picture?',
      ],
    },
  },
  {
    id: 'demo-7',
    age: 7,
    thumbnailEmoji: '🏠',
    thumbnailBg: 'bg-green-100',
    story: `Pip the small fox had always wondered what was beyond the green hill behind the house. One afternoon, when the clouds looked like cotton candy, Pip finally climbed to the top. There, tucked between two oak trees, was a hidden meadow full of fireflies — even in the daytime! Pip sat quietly and watched them dance, then carefully carried one tiny firefly home in a jar to show the family. "Look," Pip whispered, "I found a star that lives in the grass." That night, they let it go together, and it blinked goodbye until it disappeared into the sky.`,
    report: {
      observations: [
        'Draws a home with detailed features — windows, a door, a path — suggesting a strong sense of safety and belonging.',
        'Trees and sky are carefully added around the house, showing awareness of environment and context.',
        'Figures are proportional and grounded — typical of healthy 6–8 year old development.',
      ],
      conversationStarters: [
        'Who lives in the house in your drawing?',
        'What would you find if you opened that front door?',
        'What is happening just outside the picture — what comes next?',
      ],
    },
  },
  {
    id: 'demo-9',
    age: 9,
    thumbnailEmoji: '🚀',
    thumbnailBg: 'bg-blue-100',
    story: `Captain Mira had been training for this moment her whole life — ten whole years. The rocket was ready, the stars were calling. She checked her helmet one last time and pressed the big green button. The engine roared and the ground fell away fast. Up, up, up she flew, past birds and clouds and satellites, until the Earth below looked like a marble wrapped in blue and white. In the quiet of space, Mira opened her notebook and began to draw everything she saw. "Someday," she wrote underneath her sketch, "someone will look at this and know what it felt like to be brave." Then she smiled, turned the rocket toward a new star, and flew on.`,
    report: {
      observations: [
        'A detailed rocket and space scene shows high cognitive engagement and narrative thinking at this age.',
        'Strong use of perspective — objects smaller in the distance — reflects advanced spatial awareness.',
        'The figure inside the rocket has visible facial expression and gear, showing empathy and attention to character detail.',
      ],
      conversationStarters: [
        'Where is the rocket going, and who sent it there?',
        'What does the person inside the rocket see that we cannot?',
        'If you could add one more thing to this picture, what would it be?',
      ],
    },
  },
]