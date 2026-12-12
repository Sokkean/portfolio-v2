/**
 * Seeds a working portal on first run (docs/features/portal-content.md: in the MVP,
 * portal texts come from here). Safe to re-run: existing rows are kept, not duplicated.
 */
import 'dotenv/config';
import { PasswordHasher } from '@nestjs/authentication';
import { createPgAdapter } from '../src/prisma/pg-adapter.js';
import { ContentStatus, EducationType, PrismaClient } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({ adapter: createPgAdapter(process.env.DATABASE_URL!) });
const en = (text: string) => ({ en: text });

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env before seeding');
  if (await prisma.user.count()) return console.log('• admin exists, skipped');
  await prisma.user.create({ data: { name: 'Admin', email, passwordHash: await new PasswordHasher().hash(password) } });
  console.log(`• admin created: ${email} (2FA setup on first login)`);
}

async function seedProfile() {
  if (await prisma.profile.count()) return console.log('• profile exists, skipped');
  await prisma.profile.create({
    data: {
      id: 1,
      fullName: 'Sokkean',
      title: en('Backend Developer (NestJS & Laravel)'),
      bio: en(
        'I build scalable APIs, database design, and system architecture, focusing on NestJS and Laravel with clean code and high performance.',
      ),
      email: process.env.ADMIN_NOTIFY_EMAIL || process.env.ADMIN_EMAIL || 'hello@example.com',
      location: 'Phnom Penh, Cambodia',
      yearsExperience: 3,
      availableForHire: true,
    },
  });
  await prisma.socialLink.createMany({
    data: [
      { platform: 'github', url: 'https://github.com/', sortOrder: 0 },
      { platform: 'linkedin', url: 'https://www.linkedin.com/', sortOrder: 1 },
      { platform: 'telegram', url: 'https://t.me/', sortOrder: 2 },
    ],
  });
  console.log('• profile + social links created (edit them in /admin/profile)');
}

async function seedSkills() {
  if (await prisma.skillCategory.count()) return console.log('• skills exist, skipped');
  const groups: [string, [string, string, number][]][] = [
    ['Backend', [['NestJS', 'logos:nestjs', 90], ['Laravel', 'logos:laravel', 88], ['Node.js', 'logos:nodejs-icon', 85], ['PHP', 'logos:php', 85], ['TypeScript', 'logos:typescript-icon', 85]]],
    ['Database', [['PostgreSQL', 'logos:postgresql', 85], ['MySQL', 'logos:mysql-icon', 85], ['Redis', 'logos:redis', 70], ['Prisma', 'simple-icons:prisma', 80]]],
    ['DevOps & Tools', [['Docker', 'logos:docker-icon', 75], ['Cloudflare', 'logos:cloudflare-icon', 70], ['Git', 'logos:git-icon', 85], ['Linux', 'logos:linux-tux', 70]]],
    ['Frontend', [['Nuxt', 'logos:nuxt-icon', 70], ['Vue', 'logos:vue', 70], ['Tailwind CSS', 'logos:tailwindcss-icon', 75]]],
  ];
  for (const [index, [name, skills]] of groups.entries()) {
    await prisma.skillCategory.create({
      data: {
        name: en(name),
        sortOrder: index,
        skills: { create: skills.map(([skill, icon, level], i) => ({ name: skill, icon, level, sortOrder: i })) },
      },
    });
  }
  console.log('• skills created');
}

async function seedExperiences() {
  if (await prisma.experience.count()) return console.log('• experiences exist, skipped');
  await prisma.experience.createMany({
    data: [
      {
        company: 'Your Current Company',
        position: en('Backend Developer'),
        location: 'Phnom Penh',
        employmentType: 'Full-time',
        startDate: new Date('2024-01-01'),
        isCurrent: true,
        description: en('Design and build REST APIs with NestJS and PostgreSQL. Replace this sample in /admin/experiences.'),
        sortOrder: 0,
      },
      {
        company: 'Your Previous Company',
        position: en('Laravel Developer'),
        location: 'Phnom Penh',
        employmentType: 'Full-time',
        startDate: new Date('2022-01-01'),
        endDate: new Date('2023-12-31'),
        description: en('Built and maintained Laravel applications and MySQL databases. Replace this sample.'),
        sortOrder: 1,
      },
    ],
  });
  console.log('• sample experiences created');
}

async function seedProjects() {
  if (await prisma.project.count()) return console.log('• projects exist, skipped');
  const web = await prisma.projectCategory.create({ data: { name: en('Web App'), slug: 'web-app' } });
  const api = await prisma.projectCategory.create({ data: { name: en('API'), slug: 'api' } });
  const tagNames: [string, string][] = [
    ['NestJS', 'logos:nestjs'],
    ['Laravel', 'logos:laravel'],
    ['PostgreSQL', 'logos:postgresql'],
    ['MySQL', 'logos:mysql-icon'],
    ['Nuxt', 'logos:nuxt-icon'],
    ['Docker', 'logos:docker-icon'],
    ['Redis', 'logos:redis'],
  ];
  const tags = Object.fromEntries(
    await Promise.all(
      tagNames.map(async ([name, icon]) => [name, await prisma.tag.create({ data: { name, icon, slug: name.toLowerCase() } })] as const),
    ),
  );
  const samples = [
    {
      title: 'Portfolio Platform',
      slug: 'portfolio-platform',
      summary: 'This site: NestJS API, Nuxt 4 portal and admin, PostgreSQL, deployed on Cloudflare.',
      content:
        '## Overview\n\nA portfolio with a public portal and an admin panel.\n\n- NestJS 12 + Prisma + PostgreSQL\n- Nuxt 4 + Tailwind CSS\n- 2FA admin login\n\nReplace this sample in **/admin/projects**.',
      category: web.id,
      tagList: ['NestJS', 'PostgreSQL', 'Nuxt', 'Docker'],
      featured: true,
    },
    {
      title: 'POS & Inventory API',
      slug: 'pos-inventory-api',
      summary: 'REST API for point of sale and stock management with role-based access and reports.',
      content: '## Features\n\n- Sales, purchases and stock movements\n- Reports\n- Role-based access\n\nSample project.',
      category: api.id,
      tagList: ['Laravel', 'MySQL', 'Redis'],
      featured: true,
    },
    {
      title: 'School Management System',
      slug: 'school-management-system',
      summary: 'Students, classes, attendance and grades in one system for schools.',
      content: '## Modules\n\n- Students and classes\n- Attendance\n- Grades and reports\n\nSample project.',
      category: web.id,
      tagList: ['Laravel', 'MySQL'],
      featured: true,
    },
  ];
  for (const [index, p] of samples.entries()) {
    await prisma.project.create({
      data: {
        title: en(p.title),
        slug: p.slug,
        summary: en(p.summary),
        content: en(p.content),
        categoryId: p.category,
        status: ContentStatus.PUBLISHED,
        publishedAt: new Date(),
        isFeatured: p.featured,
        sortOrder: index,
        tags: { create: p.tagList.map((name) => ({ tagId: tags[name].id })) },
      },
    });
  }
  console.log('• sample projects created');
}

async function seedPortal() {
  if (await prisma.portalSection.count()) return console.log('• portal content exists, skipped');
  const sections = [
    {
      key: 'hero',
      type: 'hero',
      content: {
        greeting: en("Hi, I'm"),
        description: en(
          'I build scalable APIs, database design, and system architecture, focusing on NestJS and Laravel with clean code and high performance.',
        ),
        typingWords: [en('Backend Developer (NestJS & Laravel)'), en('API Designer'), en('Database Architect')],
        primaryButton: { label: en('View Projects'), href: '/projects', icon: 'lucide:arrow-right', iconPosition: 'right' },
        secondaryButton: { label: en('Contact Me'), href: '/#contact', icon: 'lucide:mail', iconPosition: 'left' },
      },
    },
    {
      key: 'about',
      type: 'about',
      heading: en('About Me'),
      subheading: en('Who I am'),
      content: {
        label: en('About'),
        stats: [
          { value: '3+', label: en('Years experience') },
          { value: '20+', label: en('Projects delivered') },
          { value: '10+', label: en('Happy clients') },
        ],
      },
    },
    { key: 'skills', type: 'skills', heading: en('Skills & Tools'), subheading: en('Technologies I work with every day'), content: { label: en('My Stack') } },
    {
      key: 'projects',
      type: 'projects',
      heading: en('Featured Projects'),
      subheading: en('A selection of things I have built'),
      content: { label: en('My Work'), viewAllLabel: en('View all projects') },
    },
    { key: 'experience', type: 'experience', heading: en('Experience'), subheading: en('Where I have worked'), content: { label: en('Career') } },
    {
      key: 'contact',
      type: 'contact',
      heading: en('Get In Touch'),
      subheading: en('Have a project in mind or want to work together? Send me a message.'),
      content: {
        label: en('Contact'),
        availability: en('Open for freelance and full-time roles'),
        successMessage: en("Thanks! Your message has been sent. I'll reply soon."),
      },
    },
    {
      key: 'footer',
      type: 'footer',
      isVisible: true,
      content: { text: en('Backend developer building fast, reliable APIs.'), copyright: en('All rights reserved.') },
    },
  ];
  for (const [index, s] of sections.entries()) await prisma.portalSection.create({ data: { ...s, sortOrder: index } });

  await prisma.navItem.createMany({
    data: [
      { label: en('Home'), href: '/', sortOrder: 0 },
      { label: en('About'), href: '/#about', sortOrder: 1 },
      { label: en('Projects'), href: '/projects', feature: 'projects', sortOrder: 2 },
      { label: en('Contact'), href: '/#contact', sortOrder: 3 },
    ],
  });
  await prisma.pageSeo.createMany({
    data: [
      { pageKey: 'home', metaTitle: en('Sokkean · Backend Developer'), metaDescription: en('Backend developer building scalable APIs with NestJS and Laravel.') },
      { pageKey: 'projects', metaTitle: en('Projects'), metaDescription: en('Projects built with NestJS, Laravel, PostgreSQL and more.') },
      { pageKey: 'contact', metaTitle: en('Contact'), metaDescription: en('Get in touch for freelance or full-time work.') },
    ],
  });
  console.log('• portal sections, navbar and SEO created');
}

async function seedSettings() {
  const settings: Record<string, object> = {
    general: { siteName: 'Sokkean' },
    seo: {
      defaultTitle: en('Sokkean · Backend Developer'),
      titleTemplate: '%s · Sokkean',
      defaultDescription: en('Backend developer building scalable APIs with NestJS and Laravel.'),
    },
    theme: {
      preset: 'midnight-blue',
      defaultMode: 'dark',
      allowToggle: true,
      primaryColor: null,
      background: 'particles',
      backgroundScope: 'page',
      layout: 'classic',
      particles: { density: 'medium', linkDistance: 140, speed: 0.3, interactive: true, clickAddsDots: true, depthLayers: true },
    },
    animations: { enabled: true, typingEffect: true, scrollReveal: true, clickEffect: { type: 'ripple' } },
    glass: { enabled: true },
  };
  for (const [key, value] of Object.entries(settings)) {
    await prisma.siteSetting.upsert({ where: { key }, create: { key, value }, update: {} });
  }

  const features: [string, string, string, boolean, boolean][] = [
    ['skills', 'content', 'Skills', true, false],
    ['experience', 'content', 'Experience', false, false],
    ['education', 'content', 'Education & Certificates', false, false],
    ['projects', 'content', 'Projects', true, false],
    ['services', 'content', 'Services', false, false],
    ['testimonials', 'content', 'Testimonials', false, false],
    ['blog', 'content', 'Blog', false, false],
    ['contact_form', 'content', 'Contact form', true, false],
    ['cv_download', 'content', 'CV download', true, false],
    ['portal_intro', 'portal', 'Intro screen', true, false],
    ['portal_animations', 'portal', 'Animations', true, false],
    ['portal_click_effect', 'portal', 'Click effect', false, false],
    ['portal_glass', 'portal', 'Glass design', true, false],
    ['portal_back_to_top', 'portal', 'Back to top', false, false],
    ['portal_share_buttons', 'portal', 'Share buttons', false, false],
    ['portal_language_switch', 'portal', 'Language switcher', false, false],
  ];
  for (const [key, group, name, isActive, isCore] of features) {
    await prisma.feature.upsert({ where: { key }, create: { key, group, name, isActive, isCore }, update: {} });
  }
  console.log('• settings and features ensured');
}


/** Sections, menu link and samples for the optional features (shown only when switched on in Features). */
async function seedOptionalContent() {
  const sections = [
    { key: 'education', type: 'education', heading: en('Education & Certificates'), subheading: en('What I have studied'), content: { label: en('Learning') } },
    { key: 'services', type: 'services', heading: en('What I Do'), subheading: en('Services I offer'), content: { label: en('Services'), ctaLabel: en('Get a quote') } },
    { key: 'testimonials', type: 'testimonials', heading: en('What People Say'), subheading: en('Kind words from clients and colleagues'), content: { label: en('Testimonials') } },
    { key: 'blog', type: 'blog', heading: en('Latest Articles'), subheading: en('Notes on backend development'), content: { label: en('Blog'), viewAllLabel: en('Read the blog') } },
  ];
  const { _max } = await prisma.portalSection.aggregate({ _max: { sortOrder: true } });
  let order = (_max.sortOrder ?? 0) + 1;
  for (const section of sections) {
    const exists = await prisma.portalSection.findUnique({ where: { key: section.key } });
    if (!exists) await prisma.portalSection.create({ data: { ...section, sortOrder: order++ } });
  }
  if (!(await prisma.navItem.findFirst({ where: { href: '/blog' } }))) {
    await prisma.navItem.updateMany({ where: { href: '/#contact' }, data: { sortOrder: 4 } });
    await prisma.navItem.create({ data: { label: en('Blog'), href: '/blog', feature: 'blog', sortOrder: 3 } });
  }

  if (!(await prisma.education.count())) {
    await prisma.education.createMany({
      data: [
        { type: EducationType.DEGREE, institution: 'Your University', title: en('Bachelor of Computer Science'), startDate: new Date('2018-10-01'), endDate: new Date('2022-07-31'), description: en('Sample entry: edit it in /admin/educations.'), sortOrder: 0 },
        { type: EducationType.CERTIFICATE, institution: 'Certificate Issuer', title: en('Sample Certificate'), issueDate: new Date('2024-03-01'), credentialUrl: 'https://example.com', sortOrder: 1 },
      ],
    });
  }
  if (!(await prisma.service.count())) {
    await prisma.service.createMany({
      data: [
        { title: en('API Development'), description: en('Fast, secure REST APIs with NestJS or Laravel.'), icon: 'lucide:server', features: [en('REST & auth'), en('Docs & tests')], sortOrder: 0 },
        { title: en('Database Design'), description: en('PostgreSQL and MySQL schemas that scale.'), icon: 'lucide:database', features: [en('Modeling'), en('Performance tuning')], sortOrder: 1 },
        { title: en('System Architecture'), description: en('Clean, maintainable backend structure and deployment.'), icon: 'lucide:network', features: [en('Docker'), en('Cloud deploy')], sortOrder: 2 },
      ],
    });
  }
  if (!(await prisma.testimonial.count())) {
    await prisma.testimonial.createMany({
      data: [
        { name: 'Sample Client', position: 'Product Owner', company: 'Company A', content: en('Sample testimonial: replace it in /admin/testimonials.'), rating: 5, sortOrder: 0 },
        { name: 'Sample Colleague', position: 'Team Lead', company: 'Company B', content: en('Reliable, clear communication and clean code.'), rating: 5, sortOrder: 1 },
      ],
    });
  }
  if (!(await prisma.post.count())) {
    const tag = await prisma.tag.findFirst({ where: { slug: 'nestjs' } });
    await prisma.post.create({
      data: {
        title: en('Hello, world'),
        slug: 'hello-world',
        excerpt: en('A sample post. Write your first article in /admin/posts.'),
        content: en('## Welcome\n\nThis is a sample post written in **Markdown**.\n\n- Edit it in the admin\n- Or delete it'),
        status: ContentStatus.PUBLISHED,
        publishedAt: new Date(),
        readingTime: 1,
        ...(tag && { tags: { create: [{ tagId: tag.id }] } }),
      },
    });
  }
  // Keep Contact and the footer last after adding sections.
  const sectionOrder = ['hero', 'about', 'skills', 'services', 'projects', 'experience', 'education', 'testimonials', 'blog', 'contact', 'footer'];
  const all = await prisma.portalSection.findMany({ orderBy: { sortOrder: 'asc' } });
  const rank = (k: string) => (sectionOrder.includes(k) ? sectionOrder.indexOf(k) : sectionOrder.length - 2);
  for (const [i, sec] of all.sort((a, b) => rank(a.key) - rank(b.key)).entries()) {
    await prisma.portalSection.update({ where: { key: sec.key }, data: { sortOrder: i } });
  }
  console.log('• optional sections and samples ensured (switch them on in /admin/features)');
}

async function main() {
  await seedAdmin();
  await seedProfile();
  await seedSkills();
  await seedExperiences();
  await seedProjects();
  await seedPortal();
  await seedSettings();
  await seedOptionalContent();
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
