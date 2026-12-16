'use strict';
const $ = (selector) => document.querySelector(selector);
const node = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
};
let profile;
let selectedCategory = '전체';
const dialog = $('#project-dialog');
function openProject(project) {
  $('#dialog-category').textContent = project.category;
  $('#dialog-title').textContent = project.title;
  $('#dialog-role').textContent = `역할: ${project.role}`;
  const body = $('#dialog-body');
  body.replaceChildren();
  [['활동 시점',project.period],['배경',project.context],['담당 업무',project.action],['결과',project.result],['확인 사항',project.verification]].forEach(([title,text]) => {
    const block = node('div','detail-block');
    block.append(node('h3','',title),node('p','',text));
    body.append(block);
  });
  const sources = node('details','source-details');
  sources.append(node('summary','','근거 기록'),node('p','',project.evidence));
  body.append(sources);
  dialog.showModal();
}
function renderProjects(category = selectedCategory) {
  selectedCategory = category;
  const list = $('#project-list');
  list.replaceChildren();
  const query = $('#project-search').value.trim().toLocaleLowerCase('ko');
  const projects = profile.projects.filter(p => (category === '전체' || p.category === category) && [p.title,p.summary,p.action,...p.tags].join(' ').toLocaleLowerCase('ko').includes(query));
  $('#project-count').textContent = `${projects.length}개의 경험`;
  if (!projects.length) list.append(node('p','empty-state','조건에 맞는 경험이 없습니다. 검색어나 분류를 바꿔 주세요.'));
  projects.forEach(p => {
    const card = node('button','project-card');
    card.type = 'button';
    card.setAttribute('aria-label',`${p.title} 상세 보기`);
    const tags = node('div','tags');
    p.tags.forEach(t => tags.append(node('span','',t)));
    card.append(node('span','eyebrow',p.category),node('h3','',p.title),node('p','',p.summary),tags,node('span','project-period',p.period),node('span','project-open','경험 자세히 보기'));
    card.addEventListener('click',() => openProject(p));
    list.append(card);
  });
}
function renderRows(items, target, certification = false) {
  items.forEach(item => {
    const row = node('div','skill-row');
    const heading = node('div','skill-title');
    heading.append(node('h4','',item.name),node('span','',certification ? item.status : item.level));
    row.append(heading,node('p','',item.description));
    $(target).append(row);
  });
}
async function init() {
  try {
    const response = await fetch('./data/profile.json');
    if (!response.ok) throw new Error('Profile unavailable');
    profile = await response.json();
    document.querySelectorAll('[data-field]').forEach(el => {el.textContent = profile[el.dataset.field];});
    profile.headline.forEach((text,i) => {
      if (i) $('#headline').append(document.createElement('br'));
      $('#headline').append(document.createTextNode(text));
    });
    profile.competencies.forEach(c => {
      const item = node('article','competency');
      item.append(node('span','tag',c.tag),node('h3','',c.title),node('p','',c.description));
      $('#competencies').append(item);
    });
    profile.timeline.forEach(t => {
      const item = node('article','timeline-item');
      item.append(node('div','period',t.period),node('h3','',t.title),node('p','',`${t.type} · ${t.description}`),node('span','badge',t.status));
      $('#timeline').append(item);
    });
    renderProjects();
    renderRows(profile.certifications,'#certifications',true);
    renderRows(profile.preparation,'#preparation',true);
    renderRows(profile.digitalSkills,'#digital-skills');
    const email = $('#email-link');
    email.textContent = profile.email;
    // Only an email address is allowed here; all other JSON strings render as text.
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) email.href = `mailto:${profile.email}`;
  } catch (error) {
    $('#load-error').hidden = false;
    $('#copy-email').disabled = true;
  }
}
$('#project-search').addEventListener('input',() => {if (profile) renderProjects();});
document.querySelectorAll('.filter').forEach(button => button.addEventListener('click',() => {
  if (!profile) return;
  document.querySelectorAll('.filter').forEach(b => {
    const active = b === button;
    b.classList.toggle('active',active);
    b.setAttribute('aria-pressed',String(active));
  });
  renderProjects(button.dataset.filter);
}));
$('.menu-button').addEventListener('click',() => {
  const open = $('#navigation').classList.toggle('open');
  $('.menu-button').setAttribute('aria-expanded',String(open));
});
document.querySelectorAll('nav a').forEach(a => a.addEventListener('click',() => {
  $('#navigation').classList.remove('open');
  $('.menu-button').setAttribute('aria-expanded','false');
}));
document.addEventListener('keydown',event => {
  if (event.key === 'Escape' && $('#navigation').classList.contains('open')) {
    $('#navigation').classList.remove('open');
    $('.menu-button').setAttribute('aria-expanded','false');
    $('.menu-button').focus();
  }
});
$('.dialog-close').addEventListener('click',() => dialog.close());
dialog.addEventListener('click',event => {if (event.target === dialog && (event.clientX < dialog.getBoundingClientRect().left || event.clientX > dialog.getBoundingClientRect().right || event.clientY < dialog.getBoundingClientRect().top || event.clientY > dialog.getBoundingClientRect().bottom)) dialog.close();});
$('#copy-email').addEventListener('click',async () => {
  if (!profile) return;
  try {
    await navigator.clipboard.writeText(profile.email);
    $('#copy-status').textContent = '이메일 주소를 복사했습니다.';
  } catch {
    $('#copy-status').textContent = `직접 복사해 주세요: ${profile.email}`;
  }
});
$('#print-button').addEventListener('click',() => {
  if (profile) {
    $('#project-search').value = '';
    document.querySelectorAll('.filter').forEach(b => {const active=b.dataset.filter==='전체';b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
    renderProjects('전체');
  }
  window.print();
});
init();
