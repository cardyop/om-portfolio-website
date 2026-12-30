// Everything about you, in one place. Edit this file and the whole site follows.
//
// Anything left as '' or [] is simply not shown: an empty bio hides About, an empty experience list hides
// Experience, and so on, including their links in the menu. Fill them in and they appear.

export interface Project {
  name: string
  /** One line: what it is */
  summary: string
  /** Your part in it, such as "Solo project" */
  role: string
  problem: string
  built: string
  /** Something you can prove, such as "used by 200 students" */
  result: string
  tech: string[]
  liveUrl: string
  githubUrl: string
  /** A file in public/projects, 1280 by 800. Leave '' to show the exchange or just the text. */
  screenshot: string
  /** A short conversation, shown instead of a screenshot for projects without a screen */
  exchange?: { who: string; says: string }[]
}

export interface Portfolio {
  name: string
  role: string
  intro: string
  aboutHeadline: string
  bio: string
  /** Things worth remembering, shown large below the bio */
  highlights: { figure: string; text: string }[]
  location: string
  skillsHeadline: string
  experienceHeadline: string
  contactHeadline: string
  skills: { group: string; items: string[] }[]
  experience: { role: string; organisation: string; dates: string; detail?: string }[]
  email: string
  github: string
  linkedin: string
  /** Put the file in public/ and write '/cv.pdf' */
  cv: string
  /** The address the site will live at, such as 'https://example.com'. Needed for the picture shown when it is shared. */
  siteUrl: string
  projects: Project[]
}

export const portfolio: Portfolio = {
  name: 'Om Prakash Ojha',
  role: 'Computer science student and video editor',
  intro: 'I made a college planner, a voice assistant, a race strategy tool and a coding game',
  aboutHeadline: 'I build apps and edit video',
  bio: 'I study computer science at KIIT in Bhubaneswar. I also edit videos for the IOT Labs Society and the Rigel Foundation.',
  highlights: [
    { figure: '1M+', text: 'views on one of my Instagram reels' },
    { figure: 'Winner', text: 'of a Capture the Flag cybersecurity competition' },
  ],
  location: 'Bhubaneswar, India',

  skillsHeadline: 'What I work with',
  experienceHeadline: 'Studying and editing',
  contactHeadline: 'Have an app or a video in mind?',
  skills: [ // from your resume, plus what the four projects below are built with
    { group: 'Programming', items: ['Python', 'Java', 'C', 'JavaScript'] },
    { group: 'Web and apps', items: ['HTML', 'CSS', 'React', 'Tailwind CSS', 'Electron'] },
    { group: 'Data and AI tools', items: ['pandas', 'SQLite', 'Whisper', 'Claude Code'] },
    { group: 'Video and design', items: ['After Effects', 'Premiere Pro', 'Photoshop', 'Illustrator', 'Figma'] },
    { group: 'Cybersecurity', items: ['Linux', 'Networking', 'Nmap'] },
  ],

  experience: [ // from your resume
    { role: 'B.Tech in Computer Science', organisation: 'Kalinga Institute of Industrial Technology', dates: 'July 2024 to present', detail: 'Also active in college technical societies and hackathons.' },
    { role: 'Video Editor', organisation: 'IOT Labs Society', dates: '2024 to present', detail: 'Promotional videos for events and technical workshops, from concept to final delivery.' },
    { role: 'Video Editor', organisation: 'Rigel Foundation', dates: '2025 to present', detail: 'Event coverage, highlights and Instagram content.' },
  ],

  email: 'praksh992om@gmail.com',
  github: 'https://github.com/cardyop',
  linkedin: 'https://www.linkedin.com/in/om-prakash-ojha-0a9679282/',
  cv: '', // left out for now: your resume shows your phone number and address
  siteUrl: 'https://cardyop.github.io/om-portfolio-website',

  // Best first. Everything here comes from the projects' own GitHub pages.
  projects: [
    {
      name: 'StudyDesk',
      summary: 'A tracker for college work',
      role: '',
      problem: 'Assignments, deadlines and subjects are easy to lose track of.',
      built: 'A web and Windows app with deadline reminders, a calendar, steps, repeating tasks and backups.',
      result: 'Live on the web, with version 2.1 out for Windows.',
      tech: ['React', 'Tailwind CSS', 'Electron'],
      liveUrl: 'https://cardyop.github.io/studydesk/',
      githubUrl: 'https://github.com/cardyop/studydesk',
      screenshot: '/projects/studydesk.webp',
    },
    {
      name: 'Jarvis',
      summary: 'A voice assistant for Linux',
      role: '',
      problem: 'Opening apps, finding answers and handing over bigger jobs, without touching the keyboard.',
      built: 'An assistant that listens on the laptop itself, knows its owner’s voice, and passes larger tasks to Claude Code.',
      result: 'Anyone can install it with one script. Audio never leaves the computer.',
      tech: ['Python', 'Whisper', 'Vosk', 'Piper', 'Claude Code'],
      liveUrl: '',
      githubUrl: 'https://github.com/cardyop/jarvis-voice-assistant',
      screenshot: '',
      exchange: [ // the real start and end phrases, and the notice Jarvis really shows
        { who: 'You', says: 'It’s hammer time' },
        { who: 'Jarvis', says: 'Listening. Say “over and out” when you are done' },
        { who: 'You', says: 'Play a song on YouTube. Over and out' },
      ],
    },
    {
      name: 'StratAI',
      summary: 'Race strategy analysis for Formula 1',
      role: '',
      problem: 'When should a car stop for new tyres? The answer is hidden in thousands of laps.',
      built: 'A data pipeline, a race explorer and a tyre wear model, trained on 40 races from 2023 and 2024.',
      result: 'On 21 unseen 2025 races it predicts the gain from a pit stop to within 0.67 seconds a lap. Next: beating a simple trend line.',
      tech: ['Python', 'pandas', 'OpenF1'],
      liveUrl: '',
      githubUrl: 'https://github.com/cardyop/strat-ai-',
      screenshot: '/projects/stratai.webp',
    },
    {
      name: 'CodeArena',
      summary: 'Learn to code by competing',
      role: '',
      problem: 'Practising alone gets dull.',
      built: 'A desktop app where two players race to solve the same problem, with ratings, a code editor and an AI mentor.',
      result: '40 practice problems, in Python or JavaScript.',
      tech: ['Electron', 'SQLite', 'WebSockets', 'Groq'],
      liveUrl: '',
      githubUrl: 'https://github.com/cardyop/Code-Arena',
      screenshot: '/projects/codearena.webp',
    },
  ],
}
