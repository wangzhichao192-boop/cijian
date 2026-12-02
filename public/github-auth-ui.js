import {escapeHtml as esc} from './core.js?v=20261127-p1';
import {
 loadGithubAuth,
 saveGithubAuth,
 clearGithubAuth,
 parseRepoSlug,
 createGithubRepoClient,
 resolveGithubApiBase,
} from './github-sync.js?v=20261202-s1';

let controller = null;

export function initGithubAuthDialog({onSyncNow = () => {}, getStatus = () => ''} = {}) {
 const dialog = document.querySelector('#github-auth-dialog');
 const body = document.querySelector('#github-auth-body');
 if (!dialog || !body) return {open: () => {}};

 let editing = false;
 let feedback = '';
 let feedbackError = false;
 let busy = false;
 let draftRepo = '';
 let draftToken = '';

 function render() {
  const auth = loadGithubAuth();
  if (auth && !editing) {
   const privacyBadge = auth.isPrivate
    ? '<span class="gh-badge is-private">私有仓库</span>'
    : '<span class="gh-badge is-warn">公开仓库 · 建议改为 Private</span>';
   body.innerHTML = `
    <div class="gh-connected-card">
     <div class="gh-connected-head">
      <strong>${esc(auth.owner)}/${esc(auth.repo)}</strong>
      ${privacyBadge}
     </div>
     <p class="gh-connected-meta">分支 <code>${esc(auth.branch)}</code>${auth.userLogin ? ` · GitHub @${esc(auth.userLogin)}` : ''} · Token 仅存于本机浏览器</p>
     ${getStatus() ? `<p class="gh-live-status">${esc(getStatus())}</p>` : ''}
    </div>
    ${feedback ? `<p class="gh-feedback ${feedbackError ? 'is-error' : ''}" role="status">${esc(feedback)}</p>` : ''}
    <div class="gh-actions">
     <button type="button" class="primary" data-gh-sync-now>立即同步 ↻</button>
     <button type="button" class="secondary" data-gh-edit>更换仓库 / Token</button>
     <button type="button" class="text-btn gh-logout-btn" data-gh-logout>退出登录（清除本机 Token）</button>
    </div>
    <p class="fine">退出登录不会删除本机练习记录，只会停止当前浏览器向 GitHub 同步。</p>
   `;
   return;
  }

  const prefillRepo = draftRepo || (auth ? `${auth.owner}/${auth.repo}` : 'wangzhichao192-boop/cijian-sync');
  body.innerHTML = `
   <p class="gh-intro">词间页面公开只读，但云端同步仓库<strong>只有你自己凭 Token 才能修改</strong>。Token 仅保存在当前浏览器本地，不进代码、不经过第三方服务器。</p>
   <form id="gh-auth-form" class="gh-form" autocomplete="off">
    <label class="gh-field">
     <span>私有同步仓库（用户名 / 仓库名）</span>
     <input type="text" name="repo" value="${esc(prefillRepo)}" placeholder="例如 wzccccccccc/cijian-sync" required spellcheck="false" autocomplete="off">
    </label>
    <label class="gh-field">
     <span>GitHub Fine-grained Token</span>
     <div class="gh-token-row">
      <input type="password" name="token" value="${esc(draftToken)}" placeholder="github_pat_..." required spellcheck="false" autocomplete="off">
      <button type="button" class="secondary gh-toggle-vis" data-gh-toggle-vis aria-label="显示或隐藏 Token">显示</button>
     </div>
    </label>
    ${feedback ? `<p class="gh-feedback ${feedbackError ? 'is-error' : ''}" role="status">${esc(feedback)}</p>` : ''}
    <div class="gh-actions">
     <button type="submit" class="primary" ${busy ? 'disabled' : ''}>${busy ? '正在验证权限…' : '验证并开启同步'}</button>
     ${auth ? '<button type="button" class="secondary" data-gh-cancel-edit>取消</button>' : ''}
    </div>
   </form>
   <details class="gh-guide">
    <summary>第一次怎么 1 分钟建好私有同步仓库和最小权限 Token？</summary>
    <ol>
     <li>在 GitHub 新建一个 <strong>Private（私有）</strong> 仓库（如 <code>cijian-sync</code>），勾选 <em>Add a README file</em> 初始化默认分支。</li>
     <li>打开 GitHub 右上角头像 → <strong>Settings</strong> → 左侧最下方 <strong>Developer settings</strong> → <strong>Personal access tokens</strong> → <strong>Fine-grained tokens</strong> → <strong>Generate new token</strong>。</li>
     <li><strong>Repository access</strong> 选 <strong>Only select repositories</strong>，只勾选刚建的 <code>cijian-sync</code>（连你其他仓库都碰不到）。</li>
     <li><strong>Permissions → Repository permissions → Contents</strong> 选 <strong>Read and write</strong>，生成后把 <code>github_pat_...</code> 贴到这里即可。</li>
    </ol>
   </details>
  `;
 }

 function open({editMode = false} = {}) {
  editing = !!editMode;
  feedback = '';
  feedbackError = false;
  render();
  if (!dialog.open) dialog.showModal();
 }

 function close() {
  if (dialog.open) dialog.close();
 }

 dialog.addEventListener('click', e => {
  if (e.target === dialog) {
   const r = dialog.getBoundingClientRect();
   if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
   return;
  }
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'close-github-auth') { close(); return; }
  if (b.hasAttribute('data-gh-toggle-vis')) {
   const inp = body.querySelector('input[name="token"]');
   if (inp) {
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    b.textContent = show ? '隐藏' : '显示';
   }
  } else if (b.hasAttribute('data-gh-edit')) {
   editing = true; feedback = ''; feedbackError = false; render();
  } else if (b.hasAttribute('data-gh-cancel-edit')) {
   editing = false; feedback = ''; feedbackError = false; render();
  } else if (b.hasAttribute('data-gh-logout')) {
   clearGithubAuth();
   editing = false;
   feedback = '已退出登录并清除本机 Token。';
   feedbackError = false;
   render();
  } else if (b.hasAttribute('data-gh-sync-now')) {
   feedback = '已触发同步…';
   feedbackError = false;
   render();
   Promise.resolve(onSyncNow()).finally(() => {
    feedback = getStatus() || '同步完成。';
    render();
   });
  }
 });

 body.addEventListener('submit', async e => {
  const form = e.target.closest('#gh-auth-form');
  if (!form || busy) return;
  e.preventDefault();
  const repoInput = form.elements.repo.value;
  const tokenInput = form.elements.token.value.trim();
  draftRepo = repoInput;
  draftToken = tokenInput;
  const parsed = parseRepoSlug(repoInput);
  if (!parsed) {
   feedback = '仓库格式不正确，请填 用户名/仓库名（例如 alice/cijian-sync）。';
   feedbackError = true;
   render();
   return;
  }
  if (!tokenInput) {
   feedback = '请粘贴你的 GitHub Fine-grained Token。';
   feedbackError = true;
   render();
   return;
  }
  busy = true;
  feedback = '';
  feedbackError = false;
  render();
  try {
   const client = createGithubRepoClient({
    owner: parsed.owner,
    repo: parsed.repo,
    token: tokenInput,
    apiBase: resolveGithubApiBase(),
   });
   const info = await client.verify();
   saveGithubAuth({
    owner: info.owner,
    repo: info.repo,
    branch: info.branch,
    token: tokenInput,
    isPrivate: info.isPrivate,
    userLogin: info.userLogin,
   });
   editing = false;
   draftRepo = '';
   draftToken = '';
   feedback = info.isPrivate
    ? '验证成功！已连接私有同步仓库，正在同步进度…'
    : '验证成功！提示：当前仓库为公开状态，建议在 GitHub 设为 Private 保护个人学习记录。';
   feedbackError = false;
  } catch (err) {
   feedback = err.message || '验证失败，请检查仓库名和 Token 权限。';
   feedbackError = true;
  } finally {
   busy = false;
   render();
  }
 });

 controller = {open, close, render};
 return controller;
}

export function openGithubAuthDialog(opts) {
 controller?.open(opts);
}

export function refreshGithubAuthDialog() {
 controller?.render();
}
