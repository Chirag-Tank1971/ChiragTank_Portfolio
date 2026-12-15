# Chirag Tank Portfolio - Next.js Version

A modern, responsive portfolio website built with Next.js, React, and CSS. This is a conversion of the original HTML/CSS/JS portfolio to a Next.js application.

## Features

- **Responsive Design**: Optimized for all screen sizes, from mobile devices to desktops
- **Smooth Animations**: Enhanced animations and transitions
- **React Components**: Modular, reusable component architecture
- **Form Validation**: Client-side form validation with React
- **Dynamic Routing**: Dynamic project detail pages
- **SEO Optimized**: Better meta tags and server-side rendering
- **Performance**: Automatic code splitting and image optimization

## Getting Started

### Prerequisites

- Node.js 18+ installed
- npm or yarn package manager

### Installation

1. Install dependencies:
```bash
npm install
```

2. Run the development server:
```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser

### Build for Production

```bash
npm run build
npm start
```

## Project Structure

```
├── components/
│   ├── room/            # "Reading Room" site: WebGL particle stage, sections, chrome, contact form
│   ├── reactbits/       # Adapted React Bits components (Dither Veil, Noise, Target Cursor)
│   ├── ResumeModal.js
│   ├── SentAnimation.js
│   └── SmoothScroll.js  # Lenis smooth scrolling
├── lib/
│   ├── content.js       # Home page copy, projects, skills, journey
│   ├── cases.js         # Case-study pages
│   ├── shapes.js        # Particle shape generators
│   └── roomStore.js     # Shared scroll/scene state
├── pages/
│   ├── index.js
│   ├── projects/[slug].js  # Case files
│   └── api/contact.js
├── public/assets/       # Portrait, project screenshots, résumé, favicons
└── styles/              # globals.css, room.css, reactbits.css
```

## Technologies Used

- **Next.js 16** and **React 19**
- **three.js** with **@react-three/fiber** for the particle stage
- **ogl** for the Dither Veil shader
- **framer-motion** for transitions, **Lenis** for smooth scrolling
- Plain CSS, no framework

## Deployment

This project can be deployed on:
- **Vercel** (recommended for Next.js)
- **Netlify**
- **Any Node.js hosting service**

## Improvements Over Original

1. ✅ Component-based architecture for better maintainability
2. ✅ React hooks for state management
3. ✅ Better form validation with React
4. ✅ Dynamic routing for project pages
5. ✅ Improved performance with Next.js optimizations
6. ✅ Better SEO with proper meta tags
7. ✅ Smooth scrolling and animations
8. ✅ No jQuery dependency (pure React)

## Contact

- Email: chiragtank1971@gmail.com
- LinkedIn: [Chirag Tank](https://www.linkedin.com/in/chirag-tank-72220919b/)
- GitHub: [Chirag23Tank](https://github.com/Chirag23Tank)

## License

Copyright 2021. Made by Chirag Tank
