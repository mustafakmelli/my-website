# My website

The source of [mustafakmelli.me](https://mustafakmelli.me): my work, my resume and a blog. Built with Astro and Tailwind CSS.

## Run it

Needs Node.js 24.

```sh
npm install
npm run dev      # local preview at http://localhost:4321
npm run build    # production build in dist/
npm run check    # type check
npm run lint
npm run format
```

## Change the content

| What                                         | Where                   |
| -------------------------------------------- | ----------------------- |
| Work, skills, experience, certifications     | `src/data/resume.ts`    |
| Name, description, navigation, social links  | `src/data/site.ts`      |
| Blog posts                                   | `src/content/blog/`     |
| Blog cover images (resized during the build) | `src/assets/covers/`    |
| Colours and type                             | `src/styles/global.css` |
