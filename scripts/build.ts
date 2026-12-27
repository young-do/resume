import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseResumeMarkdown } from '../src/lib/markdown.ts';
import { parseSummaryMarkdown } from '../src/lib/summaryMarkdown.ts';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const templatesDir = path.join(rootDir, 'src', 'templates');
const distDir = path.join(rootDir, 'dist');
const isProd = process.env.NODE_ENV === 'production';

const escapeHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const applyTemplate = (template: string, values: Record<string, string>): string =>
  template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => values[key] ?? '');

const analyticsScripts = isProd
  ? `
    <!-- Global site tag (gtag.js) - Google Analytics -->
    <script async src="https://www.googletagmanager.com/gtag/js?id=G-2LDBHRPKXL"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag() {
        dataLayer.push(arguments);
      }
      gtag('js', new Date());
      gtag('config', 'G-2LDBHRPKXL');
    </script>
    <script src="https://cdn.ingest-lr.com/LogRocket.min.js" crossorigin="anonymous"></script>
    <script>
      window.LogRocket && window.LogRocket.init('rbbdow/test');
    </script>`
  : '';

const renderIndexPage = async (): Promise<string> => {
  const [template, resumeMarkdown] = await Promise.all([
    readFile(path.join(templatesDir, 'index.html'), 'utf-8'),
    readFile(path.join(rootDir, 'RESUME.md'), 'utf-8'),
  ]);
  const { meta, introHtml, sections, skills } = await parseSummaryMarkdown(resumeMarkdown);

  const findSection = (title: string) => sections.find((section) => section.title === title);
  const sectionClassName = (title: string) => title.toLowerCase().replace(/\s+/g, '-');
  const sidebarSections = ['Contact', 'Education'].map(findSection).filter((section) => section !== undefined);
  const mainSections = ['Work Experience', 'Other Experience']
    .map(findSection)
    .filter((section) => section !== undefined);

  const sidebarSectionsHtml = sidebarSections
    .map(
      (section) => `
          <section class="resume-section ${sectionClassName(section.title)}-section">
            <h2>${escapeHtml(section.title)}</h2>
            <div class="section-content-html">${section.html}</div>
          </section>`,
    )
    .join('');

  const skillsHtml =
    skills.length > 0
      ? `
          <section class="resume-section skills-section">
            <h2>Skills</h2>
            <div class="skills-container">${skills
              .map(
                (skillGroup) => `
              <div class="skill-group">
                <h3>${escapeHtml(skillGroup.category)}</h3>
                <div class="skill-badges">${skillGroup.items
                  .map((item) => `<span class="skill-badge">${escapeHtml(item)}</span>`)
                  .join('')}</div>
              </div>`,
              )
              .join('')}
            </div>
          </section>`
      : '';

  const mainSectionsHtml = mainSections
    .map(
      (section) => `
          <section class="resume-section ${sectionClassName(section.title)}-section">
            <h2>${escapeHtml(section.title)}</h2>
            <div class="section-content">${section.html}</div>
          </section>`,
    )
    .join('');

  return applyTemplate(template, {
    analytics: analyticsScripts,
    name: escapeHtml(meta.name ?? ''),
    role: meta.role ? `<p class="hero-role">${escapeHtml(meta.role)}</p>` : '',
    updated: meta.updated ? `<p class="resume-updated">최근 업데이트: ${escapeHtml(meta.updated)}</p>` : '',
    intro: introHtml,
    sidebar: `${sidebarSectionsHtml}${skillsHtml}`,
    main: mainSectionsHtml,
  });
};

const renderDetailPage = async (): Promise<string> => {
  const [template, resumeDetailMarkdown] = await Promise.all([
    readFile(path.join(templatesDir, 'detail.html'), 'utf-8'),
    readFile(path.join(rootDir, 'RESUME_DETAIL.md'), 'utf-8'),
  ]);
  const { meta, sections } = await parseResumeMarkdown(resumeDetailMarkdown);

  const sectionsHtml = sections
    .map((section) => {
      if (section.type === 'content') {
        return section.html ?? '';
      }

      const itemsHtml = (section.items ?? [])
        .map((item, index) => {
          const active = index === 0;
          const activeClass = active ? ' active' : '';
          const hiddenAttr = active ? '' : ' hidden="until-found"';

          return `
      <h3 class="accordion${activeClass}">
        <span class="accordion-title">${escapeHtml(item.title)}</span>
      </h3>
      <div class="panel"${hiddenAttr}>${item.html}</div>`;
        })
        .join('');

      return `
      <h2>${escapeHtml(section.title ?? '')}</h2>
      ${section.html ?? ''}${itemsHtml}`;
    })
    .join('');

  return applyTemplate(template, {
    analytics: analyticsScripts,
    updated: escapeHtml(meta.updated ?? ''),
    sections: sectionsHtml,
  });
};

const build = async () => {
  await rm(distDir, { recursive: true, force: true });
  await mkdir(path.join(distDir, 'detail'), { recursive: true });

  await Promise.all([
    cp(path.join(rootDir, 'public'), distDir, { recursive: true }),
    cp(path.join(rootDir, 'src', 'css'), path.join(distDir, 'css'), { recursive: true }),
    cp(path.join(rootDir, 'src', 'js'), path.join(distDir, 'js'), { recursive: true }),
  ]);

  const [indexHtml, detailHtml] = await Promise.all([renderIndexPage(), renderDetailPage()]);

  await Promise.all([
    writeFile(path.join(distDir, 'index.html'), indexHtml, 'utf-8'),
    writeFile(path.join(distDir, 'detail', 'index.html'), detailHtml, 'utf-8'),
  ]);
};

await build();
