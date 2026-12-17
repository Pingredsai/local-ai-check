(() => {
  const PRESETS = {
    'win-gpu': [
      { id: 'vram-6', main: '6 GB', sub: '1660 / 3060 笔记本', label: '6G 独显（1660 / 3060 笔记本）', mem: 6 },
      { id: 'vram-8', main: '8 GB', sub: '4060 / 3060Ti / 3070', label: '8G 独显（RTX 4060 / 3060Ti）', mem: 8, default: true },
      { id: 'vram-12', main: '12 GB', sub: '3060 12G / 4070', label: '12G 独显（RTX 3060 / 4070）', mem: 12 },
      { id: 'vram-16', main: '16 GB', sub: '4060Ti / 5060Ti / 5070Ti', label: '16G 独显（RTX 4060Ti / 5070Ti）', mem: 16 },
      { id: 'vram-24', main: '24 GB', sub: 'RTX 3090 / 4090', label: '24G 独显（RTX 3090 / 4090）', mem: 24 },
      { id: 'vram-48', main: '48 GB+', sub: '双卡 / 专业工作站', label: '双卡 48G 及以上工作站', mem: 48 },
    ],
    'win-cpu': [
      { id: 'cpu-8', main: '8 GB', sub: '老款无独显办公本', label: '8G 内存老办公本（无独显）', mem: 8 },
      { id: 'cpu-16', main: '16 GB', sub: '主流公司 i5 / R5 本', label: '16G 内存公司办公本（无独显）', mem: 16, default: true },
      { id: 'cpu-32', main: '32 GB', sub: '高配轻薄办公本', label: '32G 内存高配轻薄本（无独显）', mem: 32 },
    ],
    'mac': [
      { id: 'mac-8', main: '8 GB', sub: 'M1 / M2 / M3 入门', label: 'Mac 8G 统一内存', mem: 8 },
      { id: 'mac-16', main: '16 GB', sub: 'M1–M4 主流本', label: 'Mac 16G 统一内存', mem: 16 },
      { id: 'mac-24', main: '24 GB', sub: 'M2 / M3 / M4 进阶', label: 'Mac 24G 统一内存', mem: 24 },
      { id: 'mac-32', main: '32 GB', sub: 'Pro / Max / Studio', label: 'Mac 32G 统一内存', mem: 32, default: true },
      { id: 'mac-64', main: '64 GB+', sub: 'Studio / Max 满血', label: 'Mac 64G+ 统一内存', mem: 64 },
    ],
    'team': [
      { id: 'team-low', main: '3–5 千', sub: '3–8 人内网查文档', label: '预算 3 到 5 千（12G 独显主机）', mem: 12 },
      { id: 'team-mid', main: '6–8 千', sub: '5–15 人主力内网机', label: '预算 6 到 8 千（16G 独显主力机）', mem: 16, default: true },
      { id: 'team-high', main: '1.5 万+', sub: '多部门并发 / 35B', label: '预算 1.5 万+（24G 独显节点）', mem: 24 },
    ],
  };

  const USECASE_LABEL = {
    contract: '查公司合同与制度手册（离线不出内网）',
    quote: '整理客户群杂乱报价单与表格',
    qwen4: '实测刚开源的 Qwen4-35B-A3B',
    coding: '本地写代码与日常办公问答',
  };

  const platformInputs = Array.from(document.querySelectorAll('input[name="platform"]'));
  const usecaseInputs = Array.from(document.querySelectorAll('input[name="usecase"]'));
  const ramInputs = Array.from(document.querySelectorAll('input[name="sysram"]'));
  const diskInputs = Array.from(document.querySelectorAll('input[name="diskfree"]'));

  const hwGrid = document.getElementById('hwGrid');
  const hwGridLabel = document.getElementById('hwGridLabel');
  const platformNote = document.getElementById('platformNote');
  const extraSpecBlock = document.getElementById('extraSpecBlock');

  const verdictState = document.getElementById('verdictState');
  const verdictHw = document.getElementById('verdictHw');
  const recModel = document.getElementById('recModel');
  const recSpeedNum = document.getElementById('recSpeedNum');
  const verdictSummary = document.getElementById('verdictSummary');
  const meterText = document.getElementById('meterText');
  const tickBar = document.getElementById('tickBar');
  const meterLeft = document.getElementById('meterLeft');
  const recCtx = document.getElementById('recCtx');
  const recDisk = document.getElementById('recDisk');
  const qwen4Verdict = document.getElementById('qwen4Verdict');
  const tipsList = document.getElementById('tipsList');
  const copyBtn = document.getElementById('copyReportBtn');
  const copyFeedback = document.getElementById('copyFeedback');

  let currentPresetId = 'vram-8';
  let lastPlainReport = '';

  // Build 24 physical LED ticks once
  for (let i = 0; i < 24; i++) {
    const tick = document.createElement('span');
    tick.className = 'tick';
    tickBar.appendChild(tick);
  }
  const ticks = Array.from(tickBar.querySelectorAll('.tick'));

  function getCheckedVal(inputs, fallback) {
    const hit = inputs.find((i) => i.checked);
    return hit ? hit.value : fallback;
  }

  function renderHwGrid(platform, preferredId) {
    const list = PRESETS[platform] || PRESETS['win-gpu'];
    let sel = preferredId;
    if (!list.some((x) => x.id === sel)) {
      sel = (list.find((x) => x.default) || list[0]).id;
    }
    currentPresetId = sel;

    hwGrid.innerHTML = '';
    hwGrid.style.gridTemplateColumns = list.length <= 3 ? 'repeat(3, minmax(0, 1fr))' : '';
    for (const item of list) {
      const label = document.createElement('label');
      label.className = 'hw-tile';
      label.innerHTML = `<input type="radio" name="hwpreset" value="${item.id}" ${item.id === sel ? 'checked' : ''} /><span class="hw-tile-main">${item.main}</span><span class="hw-tile-sub">${item.sub}</span>`;
      label.querySelector('input').addEventListener('change', (e) => {
        currentPresetId = e.target.value;
        evaluate();
      });
      hwGrid.appendChild(label);
    }

    if (platform === 'win-gpu') {
      hwGridLabel.textContent = '显卡与显存规格';
      platformNote.textContent = '已自动扣除约 1GB 桌面显存余量';
      extraSpecBlock.style.display = '';
    } else if (platform === 'win-cpu') {
      hwGridLabel.textContent = '办公本内存规格（纯核显 CPU 推理）';
      platformNote.textContent = '系统与日常软件先占约 6GB 内存';
      extraSpecBlock.style.display = 'none';
    } else if (platform === 'mac') {
      hwGridLabel.textContent = 'Mac 统一内存容量';
      platformNote.textContent = 'GPU 可直接调用约 75% 统一内存';
      extraSpecBlock.style.display = 'none';
    } else {
      hwGridLabel.textContent = '团队主机采购预算';
      platformNote.textContent = '单台放内网，全员浏览器访问';
      extraSpecBlock.style.display = 'none';
    }
  }

  function evaluate() {
    const platform = getCheckedVal(platformInputs, 'win-gpu');
    const usecase = getCheckedVal(usecaseInputs, 'contract');
    const ram = Number(getCheckedVal(ramInputs, '16'));
    const disk = Number(getCheckedVal(diskInputs, '50'));
    const list = PRESETS[platform];
    const preset = list.find((x) => x.id === currentPresetId) || list[0];

    let level = 'ok';
    let stateText = '稳跑推荐';
    let title = '';
    let summary = '';
    let model = '';
    let speedNum = '';
    let ctx = '';
    let diskNeed = '';
    let usedMem = 5.4;
    let availMem = preset.mem;
    let qwen4Text = '';
    const tips = [];

    if (platform === 'win-gpu') {
      const v = preset.mem;
      if (v <= 6) {
        level = usecase === 'qwen4' ? 'danger' : 'warn';
        stateText = usecase === 'qwen4' ? '显存不足 · 劝退 35B' : '轻量可用 · 锁定 4B';
        title = '6G 显存稳跑 Qwen3-4B / 2.5-3B';
        summary = '6G 显存扣掉桌面占用只剩约 5G，切忌贪大拉 8B 或 35B，锁定 Qwen3-4B Q4 体验最顺畅。';
        model = 'Qwen3-4B / 2.5-3B (Q4)';
        speedNum = '35–55';
        ctx = '锁死 4K–8K';
        diskNeed = '约 3.5 GB';
        usedMem = 3.8;
        availMem = 6;
        qwen4Text = '无法运行。Qwen4-35B-A3B 即使压到 IQ3 也要 18GB+，6G 卡强跑会疯狂卸载到内存卡成幻灯片。';
      } else if (v === 8) {
        level = usecase === 'qwen4' ? 'danger' : 'ok';
        stateText = usecase === 'qwen4' ? '别被激活 3B 骗了 · 8G 跑不动' : '甜点入门 · 日常主力稳跑';
        title = usecase === 'qwen4' ? '8G 显存装不下 Qwen4-35B，退回 Qwen3-8B' : '8G 显存甜点配置，稳跑 Qwen3-8B';
        summary = usecase === 'qwen4'
          ? 'Qwen4-35B-A3B 算得快但装得胖（35B 底座加 20B 嵌入），8G 显存一加载就爆，建议老实退回 Qwen3-8B Q4。'
          : '4060 / 3060 8G 是目前最稳的个人本地 AI 入门卡，认准 Q4_K_M 量化并锁死 8K 上下文，查合同和理表格非常流畅。';
        model = 'Qwen3-8B (Q4_K_M)';
        speedNum = '28–42';
        ctx = '必须锁死 8K（别拉 32K）';
        diskNeed = '约 5.5 GB';
        usedMem = 6.2;
        availMem = 8;
        qwen4Text = ram >= 32
          ? '传统 Ollama/llama.cpp 卸载仅 2–4 字/秒；若改用 Strata（或 50 系用 Basalt）做 MoE 分层卸载，配 32G 内存可跑 Compact 档（约 2.13bit），但长文档和代码易掉智复读，稳干活仍首选 8B。'
          : '常规部署劝退（仅 2–4 字/秒）；16G 内存也不够 Strata/Basalt 稳定卸载 35B，建议老实锁定 Qwen3-8B。';
      } else if (v === 12) {
        level = usecase === 'qwen4' ? (ram >= 32 ? 'warn' : 'danger') : 'ok';
        stateText = usecase === 'qwen4' ? (ram >= 32 ? '仅推荐换 Strata 卸载尝鲜' : '显存内存双不足 · 跑 14B') : '充裕主力 · 可跑高精度 8B / 14B';
        title = '12G 显存稳跑 Qwen3-14B Q4 或 8B Q6';
        summary = '12G 显存跑 8B Q6 毫无压力，也能锁 4K–8K 上下文跑 Qwen3-14B Q4，核对复杂合同条款更稳。';
        model = 'Qwen3-14B (Q4) / 8B (Q6)';
        speedNum = '26–45';
        ctx = '14B 锁 4K–8K · 8B 开 16K';
        diskNeed = '约 9.2 GB';
        usedMem = 9.8;
        availMem = 12;
        qwen4Text = ram >= 32
          ? '传统 Ollama 装不下；但 12G+32G/64G 内存换 Strata 卸载是尝鲜甜区（Compact 60–100+ 字/秒，Balanced 30–45 字/秒）。注意长上下文易车轱辘话，干严谨活优先 Balanced 或 14B。'
          : '传统部署装不下，16G 内存也撑不起 Strata 稳定卸载，建议跑 Qwen3-14B Q4 或升级到 32G+ 内存。';
      } else if (v === 16) {
        level = usecase === 'qwen4' ? 'warn' : 'ok';
        stateText = usecase === 'qwen4' ? '换 Strata/Basalt 可流畅跑' : '性价比天花板 · 长合同主力';
        title = '16G 独显主力稳跑 14B–27B Q4';
        summary = usecase === 'qwen4'
          ? '16G 显存用传统 Ollama 卸载 35B 偏慢，但换 Strata（5060Ti/5070Ti 可用 Basalt）配 32G+ 内存速度能拉到 50–100+ 字/秒；严谨查合同仍推荐 14B–27B Q4。'
          : '16G 显存能稳吃 14B 到 27B 级模型，非常适合小团队做长合同多条款对比与批量单据结构化清洗。';
        model = 'Qwen3-14B (Q6) / 27B (Q4)';
        speedNum = '28–50';
        ctx = '16K–32K';
        diskNeed = '约 11–17 GB';
        usedMem = 13.2;
        availMem = 16;
        qwen4Text = ram >= 32
          ? '传统部署偏慢；换 Strata（50 系显卡优先 Basalt NVFP4）配 32G+ 内存可流畅跑 Balanced 档，务必加重复惩罚防长文本死循环。'
          : '显存与系统内存双重吃紧，不建议强跑 Qwen4-35B-A3B，退回 14B Q4 体验好得多。';
      } else if (v === 24) {
        level = 'ok';
        stateText = '达标旗舰 · 甜点稳跑 Qwen4-35B';
        title = '24G 独显直接稳跑 Qwen4-35B-A3B';
        summary = '单卡 RTX 3090 / 4090 正好踩在 Qwen4-35B-A3B 消费级甜点线上，优先选 IQ3 / 3-bit 动态量化控显存峰值。';
        model = 'Qwen4-35B-A3B (IQ3)';
        speedNum = '40–70';
        ctx = '16K–32K（思考设上限）';
        diskNeed = '约 20–24 GB';
        usedMem = 20.5;
        availMem = 24;
        qwen4Text = '推荐直接跑。流畅度很高，但务必防范社区反馈的 Thinking 死循环问题，自动化 Agent 要加长度预算与重复中断。';
      } else {
        level = 'ok';
        stateText = '工作站满血 · 多部门并发';
        title = '双卡 48G+ 满血跑 Qwen4-35B 高精度';
        summary = '可直接用 vLLM / SGLang 走张量并行部署 Q4_K_M 到 Q8 高精度版本，轻松撑住多部门内网并发。';
        model = 'Qwen4-35B-A3B (Q4–Q8)';
        speedNum = '55–90+';
        ctx = '64K–128K+';
        diskNeed = '约 30–45 GB';
        usedMem = 34;
        availMem = 48;
        qwen4Text = '无压力满血运行，适合开启多模态图片理解、超长上下文代码分析与全公司内网 API 服务。';
      }
      if (disk < 25) {
        tips.push('D 盘剩余不足 20GB，下载前先腾出空间并把模型目录指到非系统盘，千万别装 Docker + WSL2 吃爆 C 盘。');
      }
    } else if (platform === 'win-cpu') {
      const m = preset.mem;
      if (m <= 8) {
        level = 'danger';
        stateText = '直接劝退 · 内存严重不足';
        title = '8G 无独显老机先别折腾本地 AI';
        summary = 'Windows 加浏览器和日常办公软件就已经吃掉 6GB 内存，强跑本地模型只会整机卡死，至少升到 16G 内存再试。';
        model = '暂不建议（最低仅测 1.7B）';
        speedNum = '4–8';
        ctx = '最多 2K';
        diskNeed = '约 1.5 GB';
        usedMem = 7.6;
        availMem = 8;
        qwen4Text = '完全无法运行，8G 内存连模型权重文件都装不下，别白费时间下载。';
      } else if (m === 16) {
        level = usecase === 'qwen4' ? 'danger' : 'ok';
        stateText = usecase === 'qwen4' ? '16G 核显跑不动 35B · 锁定 3B' : '办公本可用 · 3B 配原件检索';
        title = '16G 核显本稳跑 Qwen2.5-3B 离线查文档';
        summary = '别拿办公本聊天写长文，把它当成离线查合同与整理报价工具：实测 Qwen2.5-3B 纯 CPU 跑 10–16 字/秒，边开 WPS 不卡。';
        model = 'Qwen2.5-3B / 3-4B (Q4)';
        speedNum = '10–16';
        ctx = '锁死 4K–8K';
        diskNeed = '约 2.8 GB';
        usedMem = 9.5;
        availMem = 16;
        qwen4Text = '直接劝退。核显 16G 强拉 7B 就已经掉到 2–4 字/秒，绝对不要碰 35B。';
      } else {
        level = usecase === 'qwen4' ? 'danger' : 'ok';
        stateText = usecase === 'qwen4' ? '纯 CPU 跑 35B 过慢 · 劝退' : '高配办公本 · 4B 到 8B 稳跑';
        title = '32G 核显本稳跑 Qwen3-4B Q8 / 8B Q4';
        summary = '32G 内存很宽裕，日常离线查合同首选 Qwen3-4B 追求流畅响应，需要更强逻辑时切 8B Q4。';
        model = 'Qwen3-4B (Q8) / 8B (Q4)';
        speedNum = '8–18';
        ctx = '8K';
        diskNeed = '约 5.5 GB';
        usedMem = 14;
        availMem = 32;
        qwen4Text = '虽然内存勉强装得下 IQ3，但普通 Windows CPU 带宽太窄，实测首字等待和生成极慢，不具实用价值。';
      }
    } else if (platform === 'mac') {
      const m = preset.mem;
      if (m <= 8) {
        level = 'warn';
        stateText = '轻度体验 · 锁定 3B–4B';
        title = '8G Mac 仅推荐跑 Qwen2.5-3B / 4B';
        summary = '8G 统一内存需同时撑住系统与模型，跑 3B/4B Q4 配合 MLX 很顺畅，注意别开太多浏览器标签页。';
        model = 'Qwen2.5-3B / 3-4B (Q4)';
        speedNum = '25–40';
        ctx = '4K–8K';
        diskNeed = '约 2.8 GB';
        usedMem = 6.2;
        availMem = 8;
        qwen4Text = '无法运行，统一内存容量远低于 18GB 门槛。';
      } else if (m === 16) {
        level = usecase === 'qwen4' ? 'danger' : 'ok';
        stateText = usecase === 'qwen4' ? '16G 装不下 35B · 稳跑 8B–14B' : '安静高效 · 8B 到 14B 丝滑';
        title = '16G Mac 稳跑 Qwen3-14B Q4 / 8B Q6';
        summary = '苹果统一内存配合 MLX 加速效率远超同内存 Windows 核显，日常办公写代码非常丝滑且静音。';
        model = 'Qwen3-14B (Q4) / 8B (Q6)';
        speedNum = '22–40';
        ctx = '8K–16K';
        diskNeed = '约 9 GB';
        usedMem = 10.5;
        availMem = 16;
        qwen4Text = '内存不够。16G Mac 扣掉系统占用最多给 GPU 约 12G，硬上 35B 会疯狂读写硬盘。';
      } else if (m === 24) {
        level = 'warn';
        stateText = '卡在门槛 · 可尝鲜 IQ3';
        title = '24G Mac 刚好可尝鲜 Qwen4-35B IQ3';
        summary = '24G 统一内存可跑 Qwen4-35B-A3B 3-bit / IQ3 动态量化版；若同时开很多开发软件，日常更推荐 14B Q6。';
        model = 'Qwen4-35B (IQ3) / 14B (Q6)';
        speedNum = '28–45';
        ctx = '8K–16K（防吃满内存）';
        diskNeed = '约 19 GB';
        usedMem = 19.5;
        availMem = 24;
        qwen4Text = '刚好够格尝鲜 IQ3 / 3-bit 版本，建议关掉多余后台软件并锁定 16K 以内上下文。';
      } else if (m === 32) {
        level = 'ok';
        stateText = '全场最佳性价比 · 35B Q4 丝滑';
        title = '32G Mac 直接稳跑 Qwen4-35B Q4_K_M';
        summary = '直接上 LM Studio / Unsloth MLX 4-bit 版本，静音省电又丝滑，性价比吊打单买一张两万块显卡。';
        model = 'Qwen4-35B-A3B (Q4_K_M)';
        speedNum = '35–55';
        ctx = '16K–32K';
        diskNeed = '约 24 GB';
        usedMem = 23.5;
        availMem = 32;
        qwen4Text = '强烈推荐直接拉 Q4_K_M 主力版！注意给长思考模式加上预算上限，避开思考死循环问题。';
      } else {
        level = 'ok';
        stateText = '工作站满血 · Q6/Q8 近无损';
        title = '64G+ Mac 无损畅跑 Qwen4-35B 高精度';
        summary = '可直接跑 Q6 或 Q8 高精度版本并开启超长上下文，本地多模态与代码辅助体验直接拉满。';
        model = 'Qwen4-35B-A3B (Q6 / Q8)';
        speedNum = '40–65';
        ctx = '64K–128K';
        diskNeed = '约 38–45 GB';
        usedMem = 41;
        availMem = 64;
        qwen4Text = '毫无压力，直接选 Q6/Q8 高精度版本，几乎无精度损失。';
      }
    } else {
      if (preset.id === 'team-low') {
        level = 'ok';
        stateText = '高性价比 · 单台主机全员共用';
        title = '3–5 千配 12G 独显主机放内网最划算';
        summary = '别给每人换电脑，预算集中在 1 台 3060 12G + 32G 内存主机，全员浏览器访问内网离线知识库。';
        model = 'Qwen3-8B (Q6) / 14B (Q4)';
        speedNum = '30–45';
        ctx = '8K–16K';
        diskNeed = '预留 100 GB 固态';
        usedMem = 8.5;
        availMem = 12;
        qwen4Text = '此预算别硬追 35B；8B 到 14B 配上原件切片与出处溯源，已经覆盖 85% 小公司查合同需求。';
      } else if (preset.id === 'team-mid') {
        level = 'ok';
        stateText = '90% 小公司最稳主力档';
        title = '6–8 千配 16G 独显主机支撑 15 人团队';
        summary = '选 4060Ti / 5060Ti 16G 加 32G 内存，兼顾长合同多条款比对、报价单批量抽取与多同事访问。';
        model = 'Qwen3-14B (Q6) / 27B (Q4)';
        speedNum = '30–50';
        ctx = '16K–32K';
        diskNeed = '预留 150 GB 固态';
        usedMem = 12.8;
        availMem = 16;
        qwen4Text = '生产环境建议稳用 14B/27B；若团队一定要上 Qwen4-35B，预算建议上浮到 24G 独显或 32G Mac。';
      } else {
        level = 'ok';
        stateText = '企业内网主力 · 稳跑 35B';
        title = '1.5 万+ 配 24G 独显节点跑 Qwen4-35B';
        summary = '部署 Qwen4-35B-A3B 配合离线文档库与结构化表格同步网关，支持多部门并发且数据完全不出公司。';
        model = 'Qwen4-35B-A3B (IQ3 / Q4)';
        speedNum = '45–75';
        ctx = '32K–64K';
        diskNeed = '预留 250 GB 固态';
        usedMem = 20.5;
        availMem = 24;
        qwen4Text = '适合作为部门级主力模型上线，配合 vLLM 与思考预算保护，兼顾多模态识别、合同审核与单据抽取。';
      }
    }

    if (usecase === 'contract') {
      tips.push('查公司合同时，检索准度占七成、模型大小占三成：先按条款切片检索最相关 3 段原文，再强制标出处核对原件。');
      tips.push('行政/法务同事的 Windows 电脑别装 Docker 与 WSL2，免安装目录放 D 盘双击开浏览器才推得动。');
    } else if (usecase === 'quote') {
      tips.push('整理客户群杂乱报价单别用开放式聊天，应固定表头字段（供应商、单价、起订量、交期、含税）加校验，出错率直降 90%。');
      tips.push('先拿 5 份脱敏历史报价单跑通一轮，确认数字零错行后再对接到飞书或内部表格。');
    } else if (usecase === 'qwen4') {
      tips.push('Qwen4-35B-A3B 带 35B 底座加 20B 嵌入，下载前先确认显存或统一内存够 20GB 以上，免得白下几十个 G。');
      tips.push('超长会话高思考模式偶发死循环，跑代码或工具调用务必在客户端加最大思考 token 上限。');
    } else {
      tips.push('日常写代码或办公问答认准 Q4_K_M 量化版，体积砍半且中文逻辑几乎无损，留足显存缓冲不掉帧。');
      tips.push('写公开文案或查通用知识直接用公有云更强；涉及保密代码或内网资料才值得折腾本地部署。');
    }

    verdictState.textContent = stateText;
    verdictState.className = 'verdict-state' + (level === 'ok' ? '' : ' ' + level);
    verdictHw.textContent = platform === 'win-gpu' ? `${preset.main} 独显 · ${ram}G 内存` : preset.label;
    recModel.textContent = model;
    recSpeedNum.textContent = speedNum;
    recSpeedNum.className = 'hero-speed-num' + (level === 'ok' ? '' : ' ' + level);
    verdictSummary.textContent = summary;

    const pct = Math.min(100, Math.round((usedMem / availMem) * 100));
    const litCount = Math.max(1, Math.round((pct / 100) * 24));
    const tickClass = pct > 90 ? 'on-danger' : pct > 78 ? 'on-warn' : 'on-ok';
    ticks.forEach((t, idx) => {
      t.className = idx < litCount ? `tick ${tickClass}` : 'tick';
    });

    meterText.textContent = `${usedMem} GB / ${availMem} GB (${pct}%)`;
    meterLeft.textContent = platform === 'mac' ? '含 macOS 共享余量' : platform === 'win-cpu' ? '含 Windows 与日常软件占用' : '含约 1GB 桌面显存缓冲';

    recCtx.textContent = ctx;
    recDisk.textContent = diskNeed;
    qwen4Verdict.textContent = qwen4Text;

    tipsList.innerHTML = '';
    for (const t of tips) {
      const li = document.createElement('li');
      li.textContent = t;
      tipsList.appendChild(li);
    }

    lastPlainReport = [
      '【LocalDeploy 本地 AI 硬件体检报告】',
      `设备配置：${preset.label}` + (platform === 'win-gpu' ? `（系统内存 ${ram}G）` : ''),
      `核心用途：${USECASE_LABEL[usecase]}`,
      `体检结论：${title}`,
      `推荐模型：${model}`,
      `实测速度参考：${speedNum} 字/秒`,
      `上下文安全锁：${ctx}`,
      `Qwen4-35B-A3B 判定：${qwen4Text}`,
      '工具地址：https://pingredsai.github.io/local-ai-check/（码人百晓生）',
    ].join('\n');

    copyFeedback.textContent = '发公众号「码人百晓生」免费复核';
    copyFeedback.classList.remove('done');
  }

  platformInputs.forEach((input) => {
    input.addEventListener('change', () => {
      renderHwGrid(getCheckedVal(platformInputs, 'win-gpu'));
      evaluate();
    });
  });

  usecaseInputs.forEach((i) => i.addEventListener('change', evaluate));
  ramInputs.forEach((i) => i.addEventListener('change', evaluate));
  diskInputs.forEach((i) => i.addEventListener('change', evaluate));

  document.querySelectorAll('#matrixBody tr').forEach((row) => {
    row.addEventListener('click', () => {
      const p = row.dataset.platform;
      const presetId = row.dataset.preset;
      const ramVal = row.dataset.ram;
      const targetRadio = platformInputs.find((i) => i.value === p);
      if (targetRadio) targetRadio.checked = true;
      const ramRadio = ramInputs.find((i) => i.value === ramVal);
      if (ramRadio) ramRadio.checked = true;
      renderHwGrid(p, presetId);
      evaluate();
      document.getElementById('calculator').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(lastPlainReport);
      copyFeedback.textContent = '已复制报告！可粘到公众号「码人百晓生」免费复核';
      copyFeedback.classList.add('done');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = lastPlainReport;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      copyFeedback.textContent = '已复制报告！可直接粘贴分享或发公众号复核';
      copyFeedback.classList.add('done');
    }
  });

  renderHwGrid('win-gpu', 'vram-8');
  evaluate();
})();
