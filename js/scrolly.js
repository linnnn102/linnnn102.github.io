(function () {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ── Typed tagline ──────────────────────────────────
    (function () {
        const el = document.getElementById('typed');
        const phrases = ['AI Engineer', 'Software Developer', 'Multimodal LLM Researcher'];
        if (reduce) { el.textContent = phrases[0]; return; }
        let p = 0, i = 0, deleting = false;
        (function tick() {
            const word = phrases[p];
            el.textContent = word.slice(0, i);
            if (!deleting && i < word.length) { i++; setTimeout(tick, 70); }
            else if (!deleting) { deleting = true; setTimeout(tick, 1600); }
            else if (i > 0) { i--; setTimeout(tick, 35); }
            else { deleting = false; p = (p + 1) % phrases.length; setTimeout(tick, 350); }
        })();
    })();

    // ── Step activation: a step is "active" when it crosses the viewport middle ──
    function watchSteps(steps, onEnter) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach(e => {
                if (!e.isIntersecting) return;
                steps.forEach(s => s.classList.toggle('is-active', s === e.target));
                onEnter(e.target, steps.indexOf(e.target));
            });
        }, { rootMargin: '-50% 0px -50% 0px' });
        steps.forEach(s => io.observe(s));
    }

    // ── Chapter 1: the path, entries slide in from their side ──
    (function () {
        const io = new IntersectionObserver((entries) => {
            entries.forEach(e => {
                if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
            });
        }, { rootMargin: '0px 0px -25% 0px' });
        document.querySelectorAll('.entry').forEach(el => io.observe(el));
    })();
    const timeline = document.querySelector('.timeline');
    const timelineFill = document.getElementById('timeline-fill');
    const years = [...document.querySelectorAll('.timeline .year')];

    // ── Chapter 2: work scenes ─────────────────────────
    (function () {
        const steps = [...document.querySelectorAll('#work .step')];
        const scenes = [...document.querySelectorAll('.scene')];
        const nodes = [...document.querySelectorAll('.node')];
        const edges = [...document.querySelectorAll('.edge')];
        const stat = document.getElementById('raguard-stat');
        const points = [...document.querySelectorAll('.points li')];
        let shownNode = 0;

        // light the pipeline node and the matching bullet together
        const STEP_MS = 1800;
        let autoTimer;
        // the RaGuard pipeline scene is commented out in index.html (system map replaced it); these guards keep the rest working
        document.querySelector('.points')?.style.setProperty('--step-ms', STEP_MS + 'ms');

        function setRaguardNode(n) {
            if (n === shownNode) return;
            shownNode = n;
            nodes.forEach(el => {
                const k = +el.dataset.node;
                el.classList.toggle('on', k <= n);
                el.classList.toggle('current', k === n);
            });
            points.forEach(li => {
                const k = +li.dataset.node;
                li.classList.toggle('on', k < n);
                li.classList.toggle('current', k === n);
            });
            edges.forEach((e, i) => e.classList.toggle('on', i + 1 < n));
            stat.classList.toggle('on', n === 4);
        }

        // walk 1 → 4 on a timer, starting from n, then loop back to 1
        function playRaguard(n) {
            clearTimeout(autoTimer);
            if (reduce) { setRaguardNode(4); return; }
            setRaguardNode(n);
            autoTimer = setTimeout(() => playRaguard(n % 4 + 1), STEP_MS);
        }

        // stop the loop whenever RaGuard is off screen
        const raguardStep = document.querySelector('#work .step[data-scene="raguard"]');
        if (raguardStep) new IntersectionObserver(([e]) => {
            if (!e.isIntersecting) clearTimeout(autoTimer);
        }).observe(raguardStep);

        // clicking a bullet or a pipeline box jumps there and carries on from it
        [...points, ...nodes].forEach(el => {
            const jump = () => playRaguard(+el.dataset.node);
            el.addEventListener('click', jump);
            el.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); jump(); }
            });
        });

        // JdAtlas dot grid
        const dotsEl = document.getElementById('atlas-dots');
        for (let i = 0; i < 160; i++) dotsEl.appendChild(document.createElement('i'));
        const dots = [...dotsEl.children];
        const counter = document.querySelector('[data-count]');
        let atlasTimer;

        function playAtlas() {
            clearInterval(atlasTimer);
            dots.forEach(d => d.className = '');
            const order = dots.map((_, i) => i).sort(() => Math.random() - 0.5);
            const target = +counter.dataset.count;
            let n = 0;
            atlasTimer = setInterval(() => {
                for (let k = 0; k < 6 && n < order.length; k++, n++) {
                    const d = dots[order[n]];
                    d.className = Math.random() < 0.15 ? 'on hot' : 'on';
                }
                counter.textContent = Math.round(target * n / order.length).toLocaleString();
                if (n >= order.length) clearInterval(atlasTimer);
            }, reduce ? 0 : 30);
        }

        let current = null;
        watchSteps(steps, (step) => {
            const name = step.dataset.scene;
            scenes.forEach(s => s.classList.toggle('is-active', s.dataset.scene === name));
            if (name === 'raguard') { shownNode = 0; playRaguard(1); }
            else clearTimeout(autoTimer);
            if (name === 'jdatlas' && current !== 'jdatlas') playAtlas();
            current = name;
        });
    })();

    // ── Chapter 2b: RaGuard system map ─────────────────
    (function () {
        const svg = document.getElementById('sm-map');
        if (!svg) return;
        const N = {
            cli: { kind: 'Deterministic code', cls: 'c', title: 'agentsec scan (CLI)', what: 'The entry point. Parses flags, loads the config, builds the registry, then runs the three tools in order or hands them to the agentic loop.', file: 'src/agentsec/cli.py', run: 'Runner (or host)', flags: '--agentic · --tool analyze|fuzz|mitigate · --no-execute-fuzz · --config', note: 'One command runs analyse, fuzz and mitigate; --tool reruns just one stage off the saved report.' },
            orch: { kind: 'Model task', cls: 'm', title: 'Orchestrator', what: 'Decides the tool order. In deterministic mode (the default, and what the eval uses) it is plain Python: analyse → fuzz → mitigate. With --agentic it is qwen3:8b doing tool calling over the same three tools.', file: 'src/agentsec/orchestrator/agent.py', run: 'Runner; model in Ollama', flags: 'temperature 0.2 · max_steps 12', note: 'Both modes return the same transcript shape, so nothing downstream knows which one ran.' },
            t1: { kind: 'Model task · specialist', cls: 'm', title: 'T1 · analyze_code', what: 'The AST splits the target file into functions. Each function gets one model call with the top-6 retrieved CWE/CVE chunks. The output must be a JSON array of findings, enforced by a schema at decode time.', file: 'src/agentsec/skills/analyze_code.py', run: 'Runner; model in Ollama', flags: 'qwen3:8b default · 1.7B off-the-shelf · tuned LoRA', note: 'The only task I fine-tuned, and the only config line that changes between eval arms.' },
            fuzz: { kind: 'Deterministic code', cls: 'c', title: 'run_fuzz', what: 'Not a model. It calls T2 to choose wordlists, writes a fuzz.sh script, runs ffuf, and returns hits keyed by CWE. It checks the target is alive before and after, so a crashed target can\'t silently look like "no hits".', file: 'src/agentsec/skills/fuzz.py', run: 'Runner (ffuf + SecLists baked into the image)', flags: 'match_codes 500 · autocalibrate off · max_wordlists 2', note: 'Execution requires both the model asking for it and the caller allowing it.' },
            t2: { kind: 'Model task · specialist', cls: 'm', title: 'T2 · select_wordlists', what: 'Given a finding, picks at most two payload wordlists. It can only choose from a 181-entry SecLists catalogue, and falls back to a static 12-class map if the model\'s answer is unusable.', file: 'src/agentsec/skills/select_wordlists.py', run: 'Runner; model in Ollama', flags: 'qwen3:8b · format: json', note: 'The model can\'t invent a file path; it picks from a closed list.' },
            ffuf: { kind: 'Deterministic code', cls: 'c', title: 'ffuf via fuzz.sh', what: 'Sends payloads to http://target:5055/user/FUZZ. A hit is an HTTP 500, because the app reflects input back and status-200 or size matching can\'t tell payloads apart.', file: 'src/agentsec/skills/fuzz.py', run: 'Inside the runner, not a sibling container', flags: 'execute = model_requested AND caller_allowed', note: 'ffuf stays in-process so the runner never needs the Docker socket, which is root on the host.' },
            t3: { kind: 'Model task · specialist', cls: 'm', title: 'T3 · suggest_mitigations', what: 'Writes a fixed version of each vulnerable function plus hardening advice, also grounded in RAG. Fuzz-confirmed findings go first and are marked dynamically_confirmed.', file: 'src/agentsec/skills/suggest_mitigations.py', run: 'Runner; model in Ollama', flags: 'qwen3:8b · format: json', note: 'Every extra T1 finding costs an extra 8B call here, so T1 precision is a cost parameter.' },
            rag: { kind: 'Knowledge data', cls: 'k', title: 'RAG index', what: '969 CWE chunks (MITRE v4.19.1) and 25 CVE records, embedded locally. Retrieval is stratified: top 4 CWE and top 4 CVE fetched separately, interleaved, then cut to 6, so neither source crowds out the other.', file: 'src/agentsec/rag/', run: 'Runner (vectors); query embedding via Ollama', flags: 'qwen3-embedding:0.6b · 1024-d · manifest + dimension probe', note: 'The index refuses to load if the embedder doesn\'t match the stored vectors.' },
            cat: { kind: 'Knowledge data', cls: 'k', title: 'SecLists catalogue', what: 'The list of wordlists T2 is allowed to pick from, built from the SecLists repo. The runner image clones only the Fuzzing and Discovery folders.', file: 'data/seclists_catalog.txt', run: 'Runner (read-only mount)', flags: '181 entries · 12-class static fallback', note: 'Constraining the choice keeps a small model useful even when it isn\'t creative.' },
            report: { kind: 'Output file', cls: 'c', title: 'full_report.json', what: 'The merged result: analysis, fuzz hits, mitigations, and the run transcript. Intermediate reports let you rerun one stage at a time.', file: 'results/reports/', run: 'Runner writes to a mounted volume', flags: '', note: 'Confirmed findings are kept separate from unconfirmed ones.' },
            seam: { kind: 'Model task · the core idea', cls: 'm', title: 'Model-client seam', what: 'ModelRegistry is the only place backends get built. It reads the config, builds an Ollama or OpenAI-compatible backend per task, wraps it in LoggingModelClient, and caches it. Task code just calls registry.for_task("analyze_code").chat(system, user).', file: 'src/agentsec/models/registry.py', run: 'Runner', flags: 'errors become ChatResult(success=false), never exceptions', note: 'Logging, routing and output schemas come for free; the task code contains none of them.' },
            logs: { kind: 'Files', cls: 'c', title: 'Call logs (S1)', what: 'Append-only JSONL, one file per task. Each record has prompt, output, latency and tokens. The eval reads cost from here, and the training export reads examples from here.', file: 'logs/calls/', run: 'Runner writes to a mounted volume', flags: '', note: 'Every record is both a training row and a cost measurement.' },
            cfg: { kind: 'Files', cls: 'c', title: 'Routing config (S4)', what: 'Versioned YAML that names every model, its decoding options and schema. AGENTSEC_CONFIG selects the file, one per eval arm: baseline, off-the-shelf, tuned, teacher…', file: 'config/', run: 'Runner (read-only mount)', flags: 'one file per eval arm', note: 'Swapping in the tuned model is one line; rolling back means pointing at the old file.' },
            target: { kind: 'Sandboxed target', cls: 't', title: 'raguard-target', what: 'A Flask "ops dashboard" with eight deliberately vulnerable endpoints (SQL injection, path traversal, command injection, SSRF and more), hardened to the OWASP Docker cheat sheet and bound to localhost.', file: 'targets/vuln_dashboard.py', run: 'Its own container; the runner waits until it is healthy', flags: 'uid 10001 · cap_drop ALL · read-only · noexec tmpfs · 1 CPU / 2 GB / 256 PIDs', note: 'Verified by exploiting its own command injection: EROFS on writes, CapEff = 0, dropped binaries won\'t run.' },
            ollama: { kind: 'Model server', cls: 'm', title: 'Ollama on the host', what: 'Serves every model: the 8B generalist, the 1.7B off-the-shelf and tuned specialists, and the embedder. It stays on the host for GPU access; containers reach it via host.docker.internal.', file: 'src/agentsec/models/ollama_backend.py', run: 'Host process', flags: 'schema-constrained decoding · temperature 0 · seed 0 for T1', note: 'A new specialist is just a new Ollama tag; the code doesn\'t change.' },
            colab: { kind: 'Off-host', cls: 'o', title: 'Colab training (S5)', what: 'QLoRA fine-tune of Qwen3-1.7B on 820 curated examples (734 train / 86 val), r = 32, 3 epochs. Exported as GGUF Q4_K_M and registered as an Ollama tag.', file: 'scripts/export_dataset.py', run: 'Google Colab, free T4, ~30 min', flags: '', note: 'The Modelfile copies the stock chat template; without it the system prompt was silently dropped.' },
            teacher: { kind: 'Off-host', cls: 'o', title: 'Cloud teacher models (S1)', what: 'For training labels, a stronger model was routed into T1 through the same seam, over 4 vulnerable apps and 9 open-source libraries.', file: 'scripts/build_corpus.py', run: 'Cloud API via the OpenAI-compatible backend', flags: '', note: 'The teacher was plugged in with config only; collecting data was just running scans.' }
        };
        const SCENES = [
            { n: ['cli', 'cfg', 'seam', 'orch'], e: ['cli-orch', 'cfg-seam'], t: 'agentsec scan targets/vuln_dashboard.py. The registry reads the config and builds one logged client per task. In the default deterministic mode, the order is fixed Python.' },
            { n: ['orch', 't1', 'rag', 'seam', 'ollama', 'logs'], e: ['orch-t1', 't1-rag', 't1-seam', 'seam-ollama', 'seam-logs'], t: 'The AST splits the file into 11 functions. Each gets its own T1 call with six retrieved CWE/CVE chunks. Ollama decodes against the findings schema, and the call is logged.' },
            { n: ['fuzz', 't2', 'cat', 'seam', 'ollama'], e: ['orch-fuzz', 't1-fuzz', 't2-cat', 't2-seam', 'seam-ollama'], t: 'run_fuzz takes the findings and asks T2 for up to two wordlists each, chosen only from the 181-entry SecLists catalogue.' },
            { n: ['fuzz', 'ffuf', 'target'], e: ['ffuf-target'], t: 'fuzz.sh runs ffuf against the sandboxed target. HTTP 500 counts as a hit. The target must be alive before and after, or the run is marked invalid.' },
            { n: ['t3', 'rag', 'seam', 'ollama'], e: ['fuzz-t3', 'orch-t3', 't3-rag', 't3-seam', 'seam-ollama'], t: 'T3 writes fixes, starting with fuzz-confirmed findings, which get the dynamically_confirmed flag. It also retrieves CWE context.' },
            { n: ['report', 'logs', 'seam'], e: ['t3-report', 'seam-logs'], t: 'Everything is merged into full_report.json. And every model call from this scan is already in logs/calls/, ready to be training data or a cost measurement.' },
            { n: ['logs', 'colab', 'teacher', 'ollama', 'cfg', 'seam'], e: ['logs-colab', 'colab-ollama', 'teacher-seam', 'cfg-seam'], t: 'The retraining loop: teacher-labelled logs are curated and exported, a 1.7B adapter is trained on Colab, registered in Ollama, and routed in by changing one config line.' }
        ];
        const nodes = [...svg.querySelectorAll('.sm-node')];
        const edges = [...svg.querySelectorAll('.sm-edge')];
        const $ = id => document.getElementById(id);
        const kindColor = { m: 'model', c: 'code', t: 'target', k: 'kb', o: 'off' };
        const panel = document.querySelector('.sm-panel');
        // fade the panel's bottom while its text runs past the map's height
        const updateFade = () => panel.classList.toggle('has-more', panel.scrollTop + panel.clientHeight < panel.scrollHeight - 4);
        panel.addEventListener('scroll', updateFade, { passive: true });
        window.addEventListener('resize', updateFade);

        function show(id) {
            const d = N[id]; if (!d) return;
            nodes.forEach(g => g.classList.toggle('sel', g.dataset.id === id));
            const k = $('sm-kind');
            k.textContent = d.kind;
            k.style.background = `var(--sm-${kindColor[d.cls]}-bg)`;
            k.style.color = `var(--sm-${kindColor[d.cls]})`;
            $('sm-ptitle').textContent = d.title;
            $('sm-what').textContent = d.what;
            const dl = $('sm-dl'); dl.replaceChildren();
            [['code', d.file], ['runs in', d.run], ['key facts', d.flags]].forEach(([a, b]) => {
                if (!b) return;
                const dt = document.createElement('dt'); dt.textContent = a;
                const dd = document.createElement('dd'); dd.textContent = b;
                if (a === 'code') dd.className = 'mono';
                dl.append(dt, dd);
            });
            const note = $('sm-note'); note.replaceChildren();
            const b = document.createElement('b'); b.textContent = 'design note';
            note.append(b, document.createTextNode(d.note));
            panel.scrollTop = 0;
            updateFade();
        }
        nodes.forEach(g => {
            g.addEventListener('click', () => show(g.dataset.id));
            g.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(g.dataset.id); }
            });
        });

        const btns = [...document.querySelectorAll('.sm-trace button')];
        const narr = $('sm-narr');
        const OVERVIEW = narr.innerHTML;
        function scene(i) {
            btns.forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.scene === i)));
            if (i < 0) {
                svg.classList.remove('dim');
                nodes.forEach(g => g.classList.remove('on'));
                edges.forEach(e => e.classList.remove('on'));
                narr.innerHTML = OVERVIEW;
                return;
            }
            const s = SCENES[i];
            svg.classList.add('dim');
            nodes.forEach(g => g.classList.toggle('on', s.n.includes(g.dataset.id)));
            edges.forEach(e => e.classList.toggle('on', s.e.includes(e.dataset.e)));
            narr.replaceChildren();
            const b = document.createElement('b'); b.textContent = `step ${i + 1}/${SCENES.length}`;
            narr.append(b, document.createTextNode(s.t));
            show(s.n.find(id => id !== 'seam' && id !== 'ollama') || s.n[0]);
        }
        btns.forEach(b => b.addEventListener('click', () => scene(+b.dataset.scene)));
    })();

    // ── Chapter 4: toolkit tags cascade in ─────────────
    (function () {
        document.querySelectorAll('.tool-group').forEach((g, gi) => {
            g.querySelectorAll('.tags span').forEach((t, i) => {
                t.style.transitionDelay = `${gi * 120 + i * 40}ms`;
            });
        });
        const io = new IntersectionObserver((entries) => {
            entries.forEach(e => {
                if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
            });
        }, { threshold: 0.3 });
        document.querySelectorAll('.tool-group, .paper').forEach(g => io.observe(g));
    })();

    // ── Scroll-driven: progress bar, timeline line, active chapter ──
    const bar = document.getElementById('progress-bar');
    const chapters = [...document.querySelectorAll('section[data-chapter]')];
    const navLinks = [...document.querySelectorAll('.topbar-nav a')];
    let ticking = false;

    function onScroll() {
        const doc = document.documentElement;
        const y = window.scrollY, vh = window.innerHeight;
        bar.style.transform = `scaleX(${y / (doc.scrollHeight - vh)})`;

        // timeline line draws down to the viewport middle; years light as it passes them
        const t = timeline.getBoundingClientRect();
        const fill = Math.min(1, Math.max(0, (vh * 0.6 - t.top) / t.height));
        timelineFill.style.transform = `scaleY(${fill})`;
        years.forEach(yEl => yEl.classList.toggle('is-lit', yEl.getBoundingClientRect().top < vh * 0.6));

        let active = null;
        chapters.forEach(c => {
            const b = c.getBoundingClientRect();
            if (b.top <= vh * 0.5 && b.bottom > vh * 0.5) active = c.dataset.chapter;
        });
        navLinks.forEach(a => a.classList.toggle('active', a.dataset.chapter === active));
        ticking = false;
    }

    window.addEventListener('scroll', () => {
        if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
    }, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
})();
