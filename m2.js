/* M2 明朝历史时间引擎。 */
(async function () {
  const yearInput = document.getElementById("year");
  if (!yearInput) return;
  let db;
  try {
    const response = await fetch("./data/ming-timeline.json", {cache:"no-store"});
    if (!response.ok) throw new Error("HTTP " + response.status);
    db = await response.json();
  } catch (error) {
    console.error("M2 时间数据加载失败：", error);
    const hint = document.createElement("div");
    hint.className = "hint";
    hint.textContent = "M2 时间数据暂未加载，请确认 data/ming-timeline.json 已上传。";
    document.querySelector(".timeline")?.appendChild(hint);
    return;
  }
  const right = document.querySelector(".sidebar.right");
  if (right) {
    const section = document.createElement("div");
    section.className = "section";
    section.textContent = "明朝重大历史节点";
    section.style.marginTop = "18px";
    const list = document.createElement("div");
    list.id = "m2-event-list";
    right.append(section, list);
  }
  function emperorFor(y) {
    return db.emperors.find((e, i) =>
      y >= e.start && (y < e.end || (i === db.emperors.length - 1 && y <= e.end))
    ) || db.emperors[db.emperors.length - 1];
  }
  function render() {
    const y = Number(yearInput.value);
    const e = emperorFor(y);
    const yearLabel = document.getElementById("yearLabel");
    const eraLabel = document.getElementById("eraLabel");
    const emperorName = document.getElementById("emperorName");
    const emperorMeta = document.getElementById("emperorMeta");
    if (yearLabel) yearLabel.textContent = y + " 年";
    if (emperorName) emperorName.textContent = e.name;
    if (emperorMeta) emperorMeta.textContent = e.start + "—" + e.end + " 在位 · " + e.era;
    if (eraLabel) {
      const eraYear = Math.max(1, y - e.era_start + 1);
      eraLabel.textContent = (y < e.era_start ? "改元前 · " : e.era + " " + eraYear + " 年 · ") + e.name;
    }
    const list = document.getElementById("m2-event-list");
    if (list) {
      const events = db.events.filter(ev => ev.year === y);
      list.innerHTML = "";
      if (!events.length) {
        const empty = document.createElement("div");
        empty.className = "hint";
        empty.textContent = "本年度暂无已录入的重大事件节点。";
        list.appendChild(empty);
      }
      events.forEach(ev => {
        const card = document.createElement("div");
        card.className = "info-card";
        card.style.cursor = "pointer";
        const title = document.createElement("strong");
        title.textContent = ev.year + " · " + ev.title;
        const summary = document.createElement("div");
        summary.className = "meta";
        summary.textContent = ev.place + "｜" + ev.summary;
        const source = document.createElement("div");
        source.className = "hint";
        source.style.marginTop = "7px";
        source.textContent = "日期精度：" + ev.precision + "；可信度：" + ev.confidence + "；依据：" + ev.source;
        card.append(title, summary, source);
        card.addEventListener("click", () => {
          try { if (typeof map !== "undefined" && Number.isFinite(ev.lat) && Number.isFinite(ev.lng)) map.flyTo([ev.lat, ev.lng], 7); } catch (_) {}
          const detail = document.getElementById("detail");
          if (detail) {
            detail.innerHTML = "";
            const h = document.createElement("div"); h.className = "panel-title"; h.textContent = ev.title;
            const meta = document.createElement("div"); meta.className = "meta"; meta.textContent = ev.year + " 年 · " + ev.place;
            const body = document.createElement("div"); body.className = "info-card"; body.textContent = ev.summary;
            const citation = document.createElement("div"); citation.className = "meta";
            citation.textContent = "日期精度：" + ev.precision + "｜可信度：" + ev.confidence + "｜参考依据：" + ev.source;
            detail.append(h, meta, body, citation);
          }
        });
        list.appendChild(card);
      });
    }
  }
  yearInput.addEventListener("input", render);
  yearInput.addEventListener("change", render);
  ["prev","next","play"].forEach(id => document.getElementById(id)?.addEventListener("click", () => setTimeout(render, 0)));
  render();
})();