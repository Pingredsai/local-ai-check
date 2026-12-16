(() => {
  const PRESETS = {
    'win-gpu': [
      { id: 'vram-6', label: '6G 独显（GTX 1660 / RTX 3060 笔记本版）', mem: 6, kind: 'vram' },
      { id: 'vram-8', label: '8G 独显（RTX 4060 / 3060Ti / 3070）', mem: 8, kind: 'vram', default: true },
      { id: 'vram-12', label: '12G 独显（RTX 3060 12G / 4070 / 4070S）', mem: 12, kind: 'vram' },
      { id: 'vram-16', label: '16G 独显（RTX 4060Ti 16G / 5060Ti / 5070Ti）', mem: 16, kind: 'vram' },
      { id: 'vram-24', label: '24G 独显（RTX 3090 / 4090 / 4090D）', mem: 24, kind: 'vram' },
      { id: 'vram-48', label: '双卡 48G 及以上工作站', mem: 48, kind: 'vram' },
    ],
    'win-cpu': [
      { id: 'cpu-8', label: '8G 内存老办公本（无独显）', mem: 8, kind: 'ram' },
      { id: 'cpu-16', label: '16G 内存公司办公本（i5/R5 核显）', mem: 16, kind: 'ram', default: true },
      { id: 'cpu-32', label: '32G 内存高配轻薄本（无独显）', mem: 32, kind: 'ram' },
    ],
    'mac': [
      { id: 'mac-8', label: 'Mac 8G 统一内存（M1 / M2 / M3）', mem: 8, kind: 'unified' },
      { id: 'mac-16', label: 'Mac 16G 统一内存（M1 到 M4）', mem: 16, kind: 'unified' },
      { id: 'mac-24', label: 'Mac 24G 统一内存（M2 / M3 / M4）', mem: 24, kind: 'unified' },
      { id: 'mac-32', label: 'Mac 32G 统一内存（Pro / Max / Studio）', mem: 32, kind: 'unified', default: true },
      { id: 'mac-64', label: 'Mac 64G 及以上统一内存（Studio / Max）', mem: 64, kind: 'unified' },
    ],
    'team': [
      { id: 'team-low', label: '预算 3 到 5 千（3 到 8 人内网查文档）', mem: 12, kind: 'team' },
      { id: 'team-mid', label: '预算 6 到 8 千（5 到 15 人主力机）', mem: 16, kind: 'team', default: true },
      { id: 'team-high', label: '预算 1.5 万以上（多部门并发 / 跑 35B）', mem: 24, kind: 'team' },
    ],
  };

  const USECASE_LABEL = {
    contract: '查公司合同与制度手册（离线不出内网）',
    quote: '整理客户群杂乱报价单与表格',
    qwen4: '实测刚开源的 Qwen4-35B-A3B',
    coding: '本地写代码与日常问答提效',
  };

  const platformInputs = Array.from(document.querySelectorAll('input[name="platform"]'));
  const usecaseInputs = Array.from(document.querySelectorAll('input[name="usecase"]'));
  const hwPresetEl = document.getElementById('hwPreset');
  const hwPresetLabelEl = document.getElementById('hwPresetLabel');
  const hwHintEl = document.getElementById('hwHint');
  const extraSpecGroup = document.getElementById('extraSpecGroup');
  const sysRamEl = document.getElementById('sysRam');
  const diskFreeEl = document.getElementById('diskFree');

  const verdictBanner = document.getElementById('verdictBanner');
  const verdictTitle = document.getElementById('verdictTitle');
  const verdictSummary = document.getElementById('verdictSummary');
  const meterText = document.getElementById('meterText');
  const meterFill = document.getElementById('meterFill');
  const meterLeft = document.getElementById('meterLeft');
  const meterRight = document.getElementById('meterRight');
  const recModel = document.getElementById('recModel');
  const recSpeed = document.getElementById('recSpeed');
  const recCtx = document.getElementById('recCtx');
  const recDisk = document.getElementById('recDisk');
  const qwen4Verdict = document.getElementById('qwen4Verdict');
  const tipsList = document.getElementById('tipsList');
  const copyBtn = document.getElementById('copyReportBtn');
  const copyFeedback = document.getElementById('copyFeedback');

  let lastPlainReport = '';

  function getPlatform() {
    const checked = platformInputs.find((i) => i.checked);
    return checked ? checked.value : 'win-gpu';
  }

  function getUsecase() {
    const checked = usecaseInputs.find((i) => i.checked);
    return checked ? checked.value : 'contract';
  }

  function populatePresets(platform, preferredId) {
    const list = PRESETS[platform] || PRESETS['win-gpu'];
    hwPresetEl.innerHTML = '';
    let selectedId = preferredId;
    if (!list.some((item) => item.id === selectedId)) {
      const def = list.find((item) => item.default) || list[0];
      selectedId = def.id;
    }
    for (const item of list) {
      const opt = document.createElement('option');
      opt.value = item.id;
      opt.textContent = item.label;
      if (item.id === selectedId) opt.selected = true;
      hwPresetEl.appendChild(opt);
    }

    if (platform === 'win-gpu') {
      hwPresetLabelEl.textContent = '显卡型号与显存';
      hwHintEl.textContent = 'Windows 桌面环境本身会占用约 1GB 显存，测算已自动留出缓冲余量。';
      extraSpecGroup.style.display = '';
    } else if (platform === 'win-cpu') {
      hwPresetLabelEl.textContent = '办公本内存规格（纯核显 CPU 推理）';
      hwHintEl.textContent = '纯 CPU 推理靠系统内存带宽，Windows 加上日常办公软件会先吃掉约 6GB 内存。';
      extraSpecGroup.style.display = 'none';
    } else if (platform === 'mac') {
      hwPresetLabelEl.textContent = 'Mac 统一内存容量';
      hwHintEl.textContent = 'macOS 芯片架构允许 GPU 直接调用约 75% 统一内存，跑 MoE 大模型性价比极高。';
      extraSpecGroup.style.display = 'none';
    } else {
      hwPresetLabelEl.textContent = '团队采购预算与共用人数';
      hwHintEl.textContent = '公司内网只需配一台主机放在局域网，全员打开浏览器访问，无需给每人换显卡。';
      extraSpecGroup.style.display = 'none';
    }
  }

  function evaluate() {
    const platform = getPlatform();
    const usecase = getUsecase();
    const list = PRESETS[platform];
    const preset = list.find((x) => x.id === hwPresetEl.value) || list[0];
    const ram = Number(sysRamEl.value || 16);
    const disk = Number(diskFreeEl.value || 50);

    let level = 'ok';
    let title = '';
    let summary = '';
    let model = '';
    let speed = '';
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
        title = usecase === 'qwen4' ? '6G 显存绝对跑不动 Qwen4-35B，别白下载' : '6G 显存可跑轻量 4B 模型，查文档完全够用';
        summary = '6G 显存扣掉桌面占用后只剩约 5G，切忌贪大拉 8B 或 35B，老实选 Qwen3-4B 或 Qwen2.5-3B 体验最稳。';
        model = 'Qwen3-4B / Qwen2.5-3B (Q4_K_M)';
        speed = '35 到 55 字/秒';
        ctx = '锁死 4K 到 8K';
        diskNeed = '约 3.5 GB';
        usedMem = 3.8;
        availMem = 6;
        qwen4Text = '无法流畅运行。Qwen4-35B-A3B 即使极限压到 IQ3 也需要 18GB 以上显存，6G 卡强跑会疯狂卸载到内存卡成幻灯片。';
      } else if (v === 8) {
        level = usecase === 'qwen4' ? 'danger' : 'ok';
        title = usecase === 'qwen4' ? '别被激活 3B 骗了，8G 显存跑不动 Qwen4-35B' : '8G 显存甜点配置，稳跑 Qwen3-8B 日常干活无压力';
        summary = usecase === 'qwen4'
          ? 'Qwen4-35B-A3B 算得快但装得胖（35B 底座加 20B 嵌入），8G 显存一加载就爆，建议退回 Qwen3-8B Q4 稳跑。'
          : '4060 / 3060 8G 是目前最稳的个人本地 AI 入门卡，认准 Q4_K_M 量化并锁死 8K 上下文，日常查合同和表格非常流畅。';
        model = 'Qwen3-8B (Q4_K_M) · 备选 DS-R1-8B';
        speed = '28 到 42 字/秒';
        ctx = '必须锁死 8K（切勿拉 32K）';
        diskNeed = '约 5.5 GB';
        usedMem = 6.2;
        availMem = 8;
        qwen4Text = '劝退。哪怕你的系统内存有 32G，把 35B 的专家层通过 PCIe 卸载到内存也会掉到 2 到 4 字/秒，首字等待极慢。';
      } else if (v === 12) {
        level = usecase === 'qwen4' ? 'danger' : 'ok';
        title = usecase === 'qwen4' ? '12G 显存仍装不下 Qwen4-35B，建议稳跑 14B Q4' : '12G 显存富余度高，可跑高精度 8B 或入门 14B';
        summary = '12G 显存跑 8B Q6 毫无压力，也能锁 4K 到 8K 上下文跑 Qwen3-14B Q4，处理复杂条款核对很趁手。';
        model = 'Qwen3-14B (Q4_K_M) 或 Qwen3-8B (Q6)';
        speed = '26 到 45 字/秒';
        ctx = '14B 锁 4K 到 8K · 8B 可开 16K';
        diskNeed = '约 9.2 GB';
        usedMem = 9.8;
        availMem = 12;
        qwen4Text = '依然装不下。IQ3 量化包至少需要 18GB 显存起步，12G 显存强行加载仍会频繁卸载到内存导致严重卡顿。';
      } else if (v === 16) {
        level = usecase === 'qwen4' ? 'warn' : 'ok';
        title = usecase === 'qwen4' ? '16G 显存跑 Qwen4-35B 略吃紧，长文档会变慢' : '16G 独显性价比天花板，长合同与报价清洗主力';
        summary = usecase === 'qwen4'
          ? '16G 显存加 32G 系统内存虽可勉强跑起 IQ3 混合卸载，但长文档首字等待偏慢；日常主力更推荐 14B 到 27B Q4。'
          : '16G 显存已经能稳吃 14B 到 27B 级模型，非常适合小团队做长合同多条款对比与大批量单据结构化抽取。';
        model = 'Qwen3-14B (Q6) 或 Qwen3.8-27B (Q4)';
        speed = '28 到 50 字/秒';
        ctx = '16K 到 32K';
        diskNeed = '约 11 到 17 GB';
        usedMem = 13.2;
        availMem = 16;
        qwen4Text = ram >= 32
          ? '勉强可尝鲜（IQ3 量化 + 部分层卸载至 32G 内存），短问答可用，但长文本首字预填充较慢，不建议当高频生产主力。'
          : '显存与系统内存双重吃紧，不建议强行部署 Qwen4-35B-A3B，退回 14B Q4 体验好得多。';
      } else if (v === 24) {
        level = 'ok';
        title = '24G 旗舰门槛达标，可以直接稳跑 Qwen4-35B-A3B';
        summary = '单卡 RTX 3090 / 4090 正好踩在 Qwen4-35B-A3B 的消费级甜点线上，优先选 IQ3 / 3-bit 动态量化控制显存峰值。';
        model = 'Qwen4-35B-A3B (IQ3 / 3-bit 动态量化)';
        speed = '40 到 70 字/秒';
        ctx = '16K 到 32K（长思考务必设上限）';
        diskNeed = '约 20 到 24 GB';
        usedMem = 20.5;
        availMem = 24;
        qwen4Text = '推荐直接跑。实测流畅度非常高，但务必注意社区近期反馈的 Thinking 死循环问题，自动化任务一定要加思考预算与重复中断。';
      } else {
        level = 'ok';
        title = '双卡 48G+ 工作站，满血稳跑 Qwen4-35B 高精度版';
        summary = '可直接用 vLLM / SGLang 走张量并行部署 Q4_K_M 到 Q8 高精度版本，轻松支撑多部门内网并发调用。';
        model = 'Qwen4-35B-A3B (Q4_K_M / Q6 / FP8)';
        speed = '55 到 90+ 字/秒';
        ctx = '64K 到 128K+';
        diskNeed = '约 30 到 45 GB';
        usedMem = 34;
        availMem = 48;
        qwen4Text = '无压力满血运行。适合开启多模态理解、超长上下文代码分析与全公司内网 API 服务。';
      }
      if (disk < 25) {
        tips.push('检测到硬盘可用空间不足 20GB，务必把模型缓存目录改到 D 盘，并避开 Docker + WSL2 以防 C 盘爆红。');
      }
    } else if (platform === 'win-cpu') {
      const m = preset.mem;
      if (m <= 8) {
        level = 'danger';
        title = '8G 无独显老电脑直接劝退，先别折腾本地大模型';
        summary = 'Windows 系统加上浏览器和常用办公软件就已经吃掉约 6GB 内存，强行跑本地 AI 只会让整机卡死，建议先升级到 16G 内存。';
        model = '暂不建议（最低仅能测 Qwen3-1.7B）';
        speed = '4 到 8 字/秒（易卡顿）';
        ctx = '最多 2K';
        diskNeed = '约 1.5 GB';
        usedMem = 7.6;
        availMem = 8;
        qwen4Text = '完全无法运行。8G 内存连模型权重文件都装不下，千万别浪费时间下载。';
      } else if (m === 16) {
        level = usecase === 'qwen4' ? 'danger' : 'ok';
        title = usecase === 'qwen4' ? '16G 核显本绝对跑不动 Qwen4-35B，请锁定 3B 模型' : '16G 核显办公本能干活，锁定 3B 小模型配原件检索';
        summary = '别拿办公本去聊天写长文，把它当成「离线查合同与整理报价工具」：实测 Qwen2.5-3B 纯 CPU 跑 10 到 16 字/秒，边开 WPS 不卡顿。';
        model = 'Qwen2.5-3B 或 Qwen3-4B (Q4_K_M)';
        speed = '10 到 16 字/秒（纯 CPU）';
        ctx = '锁死 4K 到 8K';
        diskNeed = '约 2.8 GB';
        usedMem = 9.5;
        availMem = 16;
        qwen4Text = '直接劝退。核显 16G 内存强拉 7B 以上就已经掉到 2 到 4 字/秒，更不要碰 35B。';
      } else {
        level = usecase === 'qwen4' ? 'danger' : 'ok';
        title = usecase === 'qwen4' ? '32G 纯 CPU 跑 Qwen4-35B 速度太慢，不推荐' : '32G 内存办公本很稳，可跑 4B 到 8B 离线文档检索';
        summary = '32G 内存足够宽裕，日常查合同建议首选 Qwen3-4B 追求流畅响应，对推理要求高时再切 8B Q4。';
        model = 'Qwen3-4B (Q8) 或 Qwen3-8B (Q4)';
        speed = '8 到 18 字/秒（纯 CPU）';
        ctx = '8K';
        diskNeed = '约 5.5 GB';
        usedMem = 14;
        availMem = 32;
        qwen4Text = '虽然内存勉强装得下 IQ3，但普通 Windows CPU 内存带宽有限，实测吐字与首字预填充极慢，不具实用价值。';
      }
    } else if (platform === 'mac') {
      const m = preset.mem;
      if (m <= 8) {
        level = 'warn';
        title = '8G 内存 Mac 仅适合轻度体验 3B 模型';
        summary = '8G 统一内存需要同时撑住系统与模型，只推荐跑 Qwen2.5-3B 或 Qwen3-4B (Q4)，别开太多浏览器标签页。';
        model = 'Qwen2.5-3B / Qwen3-4B (Q4_K_M)';
        speed = '25 到 40 字/秒（MLX）';
        ctx = '4K 到 8K';
        diskNeed = '约 2.8 GB';
        usedMem = 6.2;
        availMem = 8;
        qwen4Text = '无法运行，统一内存容量远低于 18GB 门槛。';
      } else if (m === 16) {
        level = usecase === 'qwen4' ? 'danger' : 'ok';
        title = usecase === 'qwen4' ? '16G Mac 装不下 Qwen4-35B，稳跑 8B 到 14B 极香' : '16G Mac 跑 8B 到 14B 非常丝滑，安静不发烫';
        summary = '苹果统一内存加 MLX 加速效率远超同内存 Windows 核显，日常办公和本地写代码稳选 Qwen3-8B Q6 或 14B Q4。';
        model = 'Qwen3-14B (Q4) 或 Qwen3-8B (Q6)';
        speed = '22 到 40 字/秒（MLX）';
        ctx = '8K 到 16K';
        diskNeed = '约 9 GB';
        usedMem = 10.5;
        availMem = 16;
        qwen4Text = '内存不够。16G Mac 扣除系统占用后最多给 GPU 约 12G，硬上 35B 会疯狂交换硬盘。';
      } else if (m === 24) {
        level = 'warn';
        title = '24G Mac 刚好卡在 Qwen4-35B 入门线，可跑 IQ3 压缩版';
        summary = '24G 统一内存可尝鲜 Qwen4-35B-A3B 的 3-bit / IQ3 动态量化版；若同时开很多开发工具，日常更建议 14B Q6。';
        model = 'Qwen4-35B-A3B (IQ3) 或 Qwen3-14B (Q6)';
        speed = '28 到 45 字/秒（MLX）';
        ctx = '8K 到 16K（避免内存吃满）';
        diskNeed = '约 19 GB';
        usedMem = 19.5;
        availMem = 24;
        qwen4Text = '刚好够格尝鲜 IQ3 / 3-bit 版本，建议关掉多余后台软件并锁定 16K 以内上下文。';
      } else if (m === 32) {
        level = 'ok';
        title = '32G Mac 是跑 Qwen4-35B-A3B 的全场最佳性价比组合';
        summary = '直接上 LM Studio / Unsloth MLX 版 Q4_K_M，静音省电又丝滑，性价比远胜单独买一张两万块显卡。';
        model = 'Qwen4-35B-A3B (Q4_K_M / MLX 4-bit)';
        speed = '35 到 55 字/秒';
        ctx = '16K 到 32K';
        diskNeed = '约 24 GB';
        usedMem = 23.5;
        availMem = 32;
        qwen4Text = '强烈推荐直接拉 Q4_K_M 主力版！注意给长思考模式加上预算上限，避开社区反馈的思考死循环问题。';
      } else {
        level = 'ok';
        title = '64G+ Mac 工作站，无损畅跑 Qwen4-35B 高精度版';
        summary = '可直接跑 Q6 或 Q8 高精度版本并开启超长上下文，本地多模态与代码辅助体验直接拉满。';
        model = 'Qwen4-35B-A3B (Q6_K / Q8_0)';
        speed = '40 到 65 字/秒';
        ctx = '64K 到 128K';
        diskNeed = '约 38 到 45 GB';
        usedMem = 41;
        availMem = 64;
        qwen4Text = '毫无压力，直接选 Q6/Q8 高精度版本，几乎无精度损失。';
      }
    } else {
      if (preset.id === 'team-low') {
        level = 'ok';
        title = '3 到 5 千预算：配一台二手 12G 独显主机放内网最划算';
        summary = '别给每个员工升级电脑，把预算集中在一台 3060 12G + 32G 内存主机上，全员浏览器访问内网离线知识库。';
        model = 'Qwen3-8B (Q6) / 14B (Q4) 局域网共享';
        speed = '30 到 45 字/秒（单路）';
        ctx = '8K 到 16K';
        diskNeed = '建议预留 100 GB 固态';
        usedMem = 8.5;
        availMem = 12;
        qwen4Text = '该预算不适合硬追 Qwen4-35B-A3B；8B 到 14B 配上文档切片与出处溯源，已经能覆盖 85% 小公司查合同需求。';
      } else if (preset.id === 'team-mid') {
        level = 'ok';
        title = '6 到 8 千预算：16G 独显主力机，90% 小公司最稳方案';
        summary = '选 4060Ti 16G 或 5060Ti 16G 加 32G 内存，兼顾长合同比对、报价单批量抽取与多同事排队访问。';
        model = 'Qwen3-14B (Q6) 或 27B (Q4) 内网服务';
        speed = '30 到 50 字/秒';
        ctx = '16K 到 32K';
        diskNeed = '建议预留 150 GB 固态';
        usedMem = 12.8;
        availMem = 16;
        qwen4Text = '日常生产建议稳用 14B/27B；若团队一定要上 Qwen4-35B-A3B，建议预算上浮到 24G 独显或 32G Mac Mini/Studio。';
      } else {
        level = 'ok';
        title = '1.5 万以上预算：24G 独显或双卡内网节点，稳跑 Qwen4-35B';
        summary = '可直接部署 Qwen4-35B-A3B 配合离线文档库与结构化表格同步网关，支持多部门并发且数据完全不出公司。';
        model = 'Qwen4-35B-A3B (IQ3 / Q4) 内网服务';
        speed = '45 到 75 字/秒';
        ctx = '32K 到 64K';
        diskNeed = '建议预留 250 GB 固态';
        usedMem = 20.5;
        availMem = 24;
        qwen4Text = '可作为部门级主力模型上线，配合 vLLM 与思考长度保护，兼顾多模态图片识别、合同审核与表格抽取。';
      }
    }

    // Add scenario-specific actionable tips
    if (usecase === 'contract') {
      tips.push('查公司合同时，检索准度占七成、模型大小占三成：必须先按条款切片检索出最相关的 3 段原文，再让模型照原文答并强制标出处，彻底杜绝瞎编违约金。');
      tips.push('普通行政、法务同事的 Windows 电脑坚决别装 Docker 和 WSL2，直接用免安装目录放 D 盘双击运行才推得动。');
    } else if (usecase === 'quote') {
      tips.push('整理客户群杂乱报价单时，别用开放式聊天提问，应固定 JSON 表头（供应商、品名、单价、起订量、交期、含税）并加字段校验，出错率直降 90%。');
      tips.push('先拿 5 份脱敏历史报价单做一轮实测，确认单价与起订量零错行，再批量对接到飞书或内部表格。');
    } else if (usecase === 'qwen4') {
      tips.push('Qwen4-35B-A3B 原生带 35B 底座加 20B 嵌入，下载前先确认显存或统一内存够 20GB 以上，否则容易白下几十个 G。');
      tips.push('社区实测超长会话高思考模式偶发死循环，跑代码或工具调用时务必在客户端设置最大思考 token 上限。');
    } else {
      tips.push('日常写代码或办公问答，优先认准 Q4_K_M 量化版本，体积砍半且中文逻辑几乎无损，留足显存缓冲才能保证切换窗口不掉帧。');
      tips.push('如果只是写公开文案或查通用知识，直接用公有云旗舰模型更聪明；只有涉及保密代码或内网资料才值得折腾本地部署。');
    }

    // Update UI
    verdictBanner.className = 'verdict-banner' + (level === 'ok' ? '' : ' ' + level);
    verdictTitle.textContent = title;
    verdictSummary.textContent = summary;

    const pct = Math.min(100, Math.round((usedMem / availMem) * 100));
    meterFill.style.width = `${pct}%`;
    meterFill.className = 'meter-fill' + (pct > 90 ? ' danger' : pct > 78 ? ' warn' : '');
    meterText.textContent = `预计占用 ${usedMem} GB / 总可用 ${availMem} GB（${pct}%）`;
    meterLeft.textContent = platform === 'mac' ? '含系统共享缓冲' : platform === 'win-cpu' ? '含 Windows 与日常软件内存' : '含约 1GB Windows 桌面显存余量';
    meterRight.textContent = 'Qwen4-35B IQ3 门槛：约 20 GB';

    recModel.textContent = model;
    recSpeed.textContent = speed;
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
      `预计速度：${speed}`,
      `上下文安全锁：${ctx}`,
      `Qwen4-35B-A3B 判定：${qwen4Text}`,
      '工具来源：码人百晓生 LocalDeploy 硬件体检计算器',
    ].join('\n');

    copyFeedback.textContent = '可直接发给老板看预算，或发公众号「码人百晓生」免费复核';
    copyFeedback.classList.remove('done');
  }

  platformInputs.forEach((input) => {
    input.addEventListener('change', () => {
      populatePresets(getPlatform());
      evaluate();
    });
  });

  usecaseInputs.forEach((input) => input.addEventListener('change', evaluate));
  hwPresetEl.addEventListener('change', evaluate);
  sysRamEl.addEventListener('change', evaluate);
  diskFreeEl.addEventListener('change', evaluate);

  document.querySelectorAll('#matrixBody tr').forEach((row) => {
    row.addEventListener('click', () => {
      const p = row.dataset.platform;
      const presetId = row.dataset.preset;
      const ramVal = row.dataset.ram;
      const targetRadio = platformInputs.find((i) => i.value === p);
      if (targetRadio) targetRadio.checked = true;
      if (ramVal) sysRamEl.value = ramVal;
      populatePresets(p, presetId);
      evaluate();
      document.getElementById('calculator').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(lastPlainReport);
      copyFeedback.textContent = '已复制体检报告！可直接粘贴到公众号「码人百晓生」发消息免费复核';
      copyFeedback.classList.add('done');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = lastPlainReport;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      copyFeedback.textContent = '已复制体检报告！可直接粘贴分享或发公众号复核';
      copyFeedback.classList.add('done');
    }
  });

  populatePresets('win-gpu', 'vram-8');
  evaluate();
})();
