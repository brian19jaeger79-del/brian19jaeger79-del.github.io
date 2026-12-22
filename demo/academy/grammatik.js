/* Grammatikaufgaben der Klassen-Academies: Seiten und Themen
   Genutzt von „Meine Academies“ (Aufgabe geben) und der Lerngalaxie Academy (Aufgabe anzeigen).
   Eine Aufgabe ist „seite/thema“, z. B. „engineering-lab/passive“, oder nur „seite“ für die ganze Seite.
   Die Themen-Kürzel sind die data-mode-Werte der Seiten; geöffnet wird …/<seite>/#thema=<thema>.
   key = Speicherstand der Seite im Browser (steht auch in track.js). */
window.ACA_GRAM = (function () {
  var G = { pages: [
    { id: "tense-quest", title: "Tense Trainer", key: "jaegerTenseQuest.v1", topics: [["present", "Simple Present"], ["presentprog", "Present Progressive"], ["past", "Simple Past"], ["pastprog", "Past Progressive"], ["perfect", "Present Perfect"], ["perfectprog", "Present Perfect Progressive"], ["pastperfect", "Past Perfect"], ["will", "will-future"], ["goingto", "going-to-future"], ["futprog", "Present Progressive for the future"], ["vspresent", "Simple Present or Present Progressive?"], ["vspastprog", "Simple Past or Past Progressive?"], ["vsperfect", "Simple Past or Present Perfect?"], ["vspastperfect", "Simple Past or Past Perfect?"], ["vsperfectprog", "Present Perfect: simple or progressive?"], ["vsfuture", "will, going to or arrangement?"], ["mixed", "All tenses mixed"], ["drag", "Drag & drop"], ["order", "Word order"], ["write", "Write a sentence"], ["story", "Story missions"]] },
    { id: "engineering-lab", title: "Engineering Grammar Lab", key: "jaegerEngineeringLab.v2", topics: [["present", "Present: simple & progressive"], ["past", "Past: simple & progressive"], ["perfect", "Present perfect: simple & progressive"], ["pastperfect", "Past perfect: the earlier past"], ["future", "Future: plans, predictions & completion"], ["passive", "Active & passive"], ["conditionals", "Conditionals & wishes"], ["reported", "Reported speech & questions"], ["clauses", "Relative & participle clauses"], ["patterns", "Gerund & infinitive"], ["modals", "Modals: deduction & obligation"], ["mixed", "Mixed grammar"], ["drag", "Drag & drop"], ["order", "Sentence building"], ["write", "Sentence transformations"], ["story", "Story missions"]] },
    { id: "abitur-lab", title: "Abitur Grammar Lab", key: "jaegerAbiturLab", topics: [["present", "Present: Simple & Progressive"], ["past", "Past: Simple & Progressive"], ["perfect", "Present Perfect: Simple & Progressive"], ["pastperfect", "Past Perfect: Earlier Past"], ["future", "Future: Plans, Predictions & Completion"], ["passive", "Active & Passive"], ["conditionals", "Conditionals & Wishes"], ["reported", "Reported Speech & Questions"], ["clauses", "Relative & Participle Clauses"], ["patterns", "Gerund & Infinitive"], ["modals", "Modals: Deduction & Obligation"], ["mixed", "Mixed Grammar"], ["drag", "Drag & Drop"], ["order", "Sentence Building"], ["write", "Sentence Transformations"], ["story", "Story Missions"]] },
    { id: "simple-past-quest", title: "Simple Past Quest", key: "jaegerPastQuest.v2", topics: [["regular", "Regular verbs"], ["irregular", "Irregular verbs"], ["mixed", "Mixed verbs + was/were"], ["negative", "Negative statements"], ["questions", "Questions"], ["drag", "Drag & drop"], ["order", "Word order"], ["write", "Write a sentence"], ["story", "Story quests"]] },
  ] };
  G.get = function (p) { var a = String(p || "").split("/"), P = G.pages.find(function (x) { return x.id === a[0]; }); if (!P) return null;
    var T = a[1] ? P.topics.find(function (x) { return x[0] === a[1]; }) : null; if (a[1] && !T) return null;
    return { page: P.id, title: P.title, key: P.key, topic: a[1] || "", label: T ? T[1] : P.title }; };
  G.href = function (p, base) { var g = G.get(p); return g ? (g.page === "abitur-lab" ? "" : base || "") + "/" + g.page + "/" + (g.topic ? "#thema=" + g.topic : "") : "#"; };
  /* erledigt = eine Übung geschafft: 10 richtig gelöste Sätze (Story: eine Station) */
  G.need = function (p) { return /\/story$/.test(p) ? 1 : 10; };
  /* Anzahl aus gemeldeten Daten ({"seite/thema": n}) */
  G.count = function (p, m) { m = m || {}; return String(p).indexOf("/") > 0 ? m[p] || 0 : Object.keys(m).reduce(function (n, k) { return n + (k.indexOf(p + "/") === 0 ? m[k] : 0); }, 0); };
  /* Anzahl aus dem Speicherstand dieses Geräts */
  G.solved = function (p) { var g = G.get(p), s = {}; if (!g) return 0; try { s = (JSON.parse(localStorage.getItem(g.key) || "{}") || {}).solved || {}; } catch (e) {}
    return Object.keys(s).filter(function (k) { return s[k] && (!g.topic || k.split("-")[0] === g.topic); }).length; };
  G.done = function (p) { return G.solved(p) >= G.need(p); };
  return G;
})();
