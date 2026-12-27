import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseResumeMarkdown } from '../src/lib/markdown.ts';
import { parseSummaryMarkdown } from '../src/lib/summaryMarkdown.ts';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(rootDir, 'dist');
const isProd = process.env.NODE_ENV === 'production';

const escapeHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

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
  const resumeMarkdown = await readFile(path.join(rootDir, 'RESUME.md'), 'utf-8');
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

  return `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="X-UA-Compatible" content="IE=edge" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>이력서 - 조영도</title>
    <link rel="icon" type="image/x-icon" href="./favicon.ico" />
    <link rel="stylesheet" href="./css/index-page.css" />${analyticsScripts}
  </head>
  <body>
    <main class="resume-page">
      <header class="resume-hero">
        <div class="hero-header-row">
          <div class="hero-title-area">
            <h1>${escapeHtml(meta.name ?? '')}</h1>
            ${meta.role ? `<p class="hero-role">${escapeHtml(meta.role)}</p>` : ''}
          </div>
          ${meta.updated ? `<p class="resume-updated">최근 업데이트: ${escapeHtml(meta.updated)}</p>` : ''}
        </div>

        <div class="resume-intro">${introHtml}</div>
      </header>

      <div class="resume-layout">
        <aside class="resume-sidebar">${sidebarSectionsHtml}${skillsHtml}
        </aside>

        <div class="resume-main">${mainSectionsHtml}
        </div>
      </div>
    </main>
  </body>
</html>
`;
};

const renderDetailPage = async (): Promise<string> => {
  const resumeDetailMarkdown = await readFile(path.join(rootDir, 'RESUME_DETAIL.md'), 'utf-8');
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

  return `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="X-UA-Compatible" content="IE=edge" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>상세 이력서 - 조영도</title>
    <link rel="icon" type="image/x-icon" href="../favicon.ico" />
    <link rel="stylesheet" href="../css/detail-page.css" />${analyticsScripts}
  </head>
  <body>
    <div class="progress-bar"></div>

    <main>
      <p class="version not-important">마지막 수정일: ${escapeHtml(meta.updated ?? '')}</p>
      ${sectionsHtml}
    </main>

    <script>
      const setScrollPercent = () => {
        const docElem = document.documentElement;
        const docBody = document.body;
        const scrollTop = docElem.scrollTop || docBody.scrollTop;
        const scrollBottom = (docElem.scrollHeight || docBody.scrollHeight) - window.innerHeight;
        const scrollPercent = (scrollTop / scrollBottom) * 100 + '%';

        document.querySelectorAll('.progress-bar').forEach((element) => {
          element.style.setProperty('--scrollAmount', scrollPercent);
        });
      };

      document.addEventListener('scroll', setScrollPercent);
      document.addEventListener('click', setScrollPercent);

      document.querySelectorAll('.accordion').forEach((accordion) => {
        accordion.addEventListener('click', () => {
          accordion.classList.toggle('active');

          const panel = accordion.nextElementSibling;
          if (accordion.classList.contains('active')) {
            panel?.removeAttribute('hidden');
          } else {
            panel?.setAttribute('hidden', 'until-found');
          }
        });
      });

      document.querySelectorAll('.panel').forEach((panel) => {
        panel.addEventListener('beforematch', () => {
          panel.previousElementSibling?.classList.add('active');
        });
      });
    </script>
  </body>
</html>
`;
};

const build = async () => {
  await rm(distDir, { recursive: true, force: true });
  await mkdir(path.join(distDir, 'detail'), { recursive: true });

  await cp(path.join(rootDir, 'public'), distDir, { recursive: true });
  await cp(path.join(rootDir, 'src', 'css'), path.join(distDir, 'css'), { recursive: true });

  const [indexHtml, detailHtml] = await Promise.all([renderIndexPage(), renderDetailPage()]);

  await Promise.all([
    writeFile(path.join(distDir, 'index.html'), indexHtml, 'utf-8'),
    writeFile(path.join(distDir, 'detail', 'index.html'), detailHtml, 'utf-8'),
  ]);
};

await build();
