const STORAGE_KEY = "copa-prompts-placar-v1";
const SNAPSHOT_KEY = "copa-prompts-placar-snapshots-v1";
const AUTO_SAVE_INTERVAL_MS = 5 * 60 * 1000;
const MAX_SNAPSHOTS = 96;
const channel = "BroadcastChannel" in window ? new BroadcastChannel("copa-prompts-live") : null;

const initialData = {
    selectedGroupId: "g1",
    groups: [
        {
            id: "g1",
            name: "Grupo 1",
            area: "Área Criminal",
            teams: [
                team("Progressão dos Prompts"),
                team("Dominus Lex"),
                team("Equipe na hora"),
                team("Filósofos do Direito Penal"),
                team("Atlas"),
                team("Ocultas"),
                team("In dubio pro MP"),
                team("ProgAmadores")
            ]
        },
        {
            id: "g2",
            name: "Grupo 2",
            area: "Área Cível",
            teams: [
                team("A Grande Família"),
                team("Algoritmo da Gameleira"),
                team("Canarana Jurídica"),
                team("Promptoria da Educação"),
                team("Prompt_Gol Futebol Club"),
                team("Socioeducação F.C")
            ]
        },
        {
            id: "g3",
            name: "Grupo 3",
            area: "Interior",
            teams: [
                team("ML"),
                team("NeymarIA"),
                team("Balsa FC"),
                team("Seringueiros")
            ]
        },
        {
            id: "g4",
            name: "Grupo 4",
            area: "Área Extrajudicial",
            teams: [
                team("Guardiões do Erário"),
                team("Glow Fingers"),
                team("PMA EXTRA"),
                team("Promptuário do SUS"),
                team("Inteligência Ambiental"),
                team("Prompt em Tramitação")
            ]
        },
        {
            id: "g5",
            name: "Grupo 5",
            area: "Área Meio",
            teams: [
                team("Dinamite 10"),
                team("FiscAIs do Prompt"),
                team("MP - Ministério do Prompt"),
                team("CyberPrompt"),
                team("Mentes Sintéticas"),
                team("SeSumiuFoiProDAMP"),
                team("Liga da Justiça de Gênero"),
                team("Valkírias do Prompt")
            ]
        }
    ]
};

function team(name) {
    return {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
        name,
        goals: 0,
        post: 0,
        out: 0
    };
}

let data = loadData();

const params = new URLSearchParams(location.search);
const isAdminMode = params.has("admin");

const groupFilter = document.querySelector("#groupFilter");
const teamSelect = document.querySelector("#teamSelect");
const groupTitle = document.querySelector("#groupTitle");
const scoreRows = document.querySelector("#scoreRows");
const adminPanel = document.querySelector("#adminPanel");
const goalsInput = document.querySelector("#goalsInput");
const postInput = document.querySelector("#postInput");
const outInput = document.querySelector("#outInput");
const newTeamName = document.querySelector("#newTeamName");
const importJsonInput = document.querySelector("#importJsonInput");
const autosaveStatus = document.querySelector("#autosaveStatus");
const mainGrid = document.querySelector(".main-grid");

if (isAdminMode) {
    mainGrid.classList.add("is-admin-mode");
} else {
    mainGrid.classList.add("is-score-mode");
    adminPanel.classList.add("hidden");
}

function loadData() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return structuredCloneSafe(initialData);

    try {
        return JSON.parse(saved);
    } catch {
        return structuredCloneSafe(initialData);
    }
}

function saveData(shouldBroadcast = true) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    if (shouldBroadcast && channel) {
        channel.postMessage({ type: "update", data });
    }
}

function structuredCloneSafe(value) {
    return JSON.parse(JSON.stringify(value));
}

function getSelectedGroup() {
    return data.groups.find(group => group.id === data.selectedGroupId) || data.groups[0];
}

function sortTeams(teams) {
    return [...teams].sort((a, b) => {
        if (b.goals !== a.goals) return b.goals - a.goals;
        if (a.out !== b.out) return a.out - b.out;
        if (b.post !== a.post) return b.post - a.post;
        return a.name.localeCompare(b.name, "pt-BR");
    });
}

function render() {
    renderGroups();
    renderTeams();
    renderTable();
}

function renderGroups() {
    groupFilter.innerHTML = data.groups.map(group => `
<option value="${group.id}" ${group.id === data.selectedGroupId ? "selected" : ""}>
  ${group.name} · ${group.area}
</option>
      `).join("");

    const group = getSelectedGroup();
    groupTitle.textContent = `${group.name} · ${group.area}`;
}

function renderTeams() {
    const group = getSelectedGroup();
    const selectedTeamId = teamSelect.value;
    const sortedTeams = sortTeams(group.teams);
    const selectedTeamExists = sortedTeams.some(teamItem => teamItem.id === selectedTeamId);

    teamSelect.innerHTML = sortedTeams.map(teamItem => `
<option value="${teamItem.id}">${escapeHtml(teamItem.name)}</option>
      `).join("");

    if (selectedTeamExists) {
        teamSelect.value = selectedTeamId;
    }

    updateInputsFromSelectedTeam();
}

function renderTable() {
    const group = getSelectedGroup();
    const sorted = sortTeams(group.teams);

    scoreRows.innerHTML = sorted.map((teamItem, index) => `
<tr>
  <td class="rank">${index + 1}º</td>
  <td class="team-name">${escapeHtml(teamItem.name)}</td>
  <td class="metric">${teamItem.goals}</td>
  <td class="metric blue">${teamItem.post}</td>
  <td class="metric red">${teamItem.out}</td>
</tr>
      `).join("");
}

function escapeHtml(text) {
    return String(text)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function findSelectedTeam() {
    const group = getSelectedGroup();
    return group.teams.find(teamItem => teamItem.id === teamSelect.value) || group.teams[0];
}

function updateInputsFromSelectedTeam() {
    const selected = findSelectedTeam();
    if (!selected) return;
    goalsInput.value = selected.goals;
    postInput.value = selected.post;
    outInput.value = selected.out;
}

function updateSelectedTeam(values) {
    const selected = findSelectedTeam();
    if (!selected) return;

    selected.goals = clampNumber(values.goals ?? selected.goals);
    selected.post = clampNumber(values.post ?? selected.post);
    selected.out = clampNumber(values.out ?? selected.out);

    saveData();
    render();
}

function clampNumber(value) {
    const number = Number(value);
    if (Number.isNaN(number) || number < 0) return 0;
    return Math.floor(number);
}

function getTimestamp() {
    return new Date().toISOString().replace("T", " ").slice(0, 19);
}

function getFileTimestamp() {
    return new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
}

function getScoreRows() {
    return data.groups.flatMap(group => sortTeams(group.teams).map((teamItem, index) => ({
        grupo: group.name,
        area: group.area,
        posicao: index + 1,
        time: teamItem.name,
        gols: teamItem.goals,
        trave: teamItem.post,
        fora: teamItem.out
    })));
}

function escapeCsv(value) {
    return `"${String(value).replaceAll('"', '""')}"`;
}

function downloadFile(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

function exportCsv() {
    const headers = ["grupo", "area", "posicao", "time", "gols", "trave", "fora"];
    const rows = getScoreRows().map(row => headers.map(header => escapeCsv(row[header])).join(","));
    const csv = [headers.join(","), ...rows].join("\n");
    downloadFile(`placar-copa-prompts-${getFileTimestamp()}.csv`, csv, "text/csv;charset=utf-8");
}

function exportJson() {
    const payload = {
        exportedAt: getTimestamp(),
        data
    };
    downloadFile(
        `placar-copa-prompts-${getFileTimestamp()}.json`,
        JSON.stringify(payload, null, 2),
        "application/json;charset=utf-8"
    );
}

function getSnapshots() {
    try {
        return JSON.parse(localStorage.getItem(SNAPSHOT_KEY)) || [];
    } catch {
        return [];
    }
}

function setSnapshots(snapshots) {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshots.slice(-MAX_SNAPSHOTS)));
}

function createSnapshot(reason = "manual") {
    const snapshot = {
        savedAt: getTimestamp(),
        reason,
        data: structuredCloneSafe(data)
    };
    const snapshots = getSnapshots();
    snapshots.push(snapshot);
    setSnapshots(snapshots);
    autosaveStatus.textContent = `Autosave: último salvamento em ${snapshot.savedAt}.`;
}

function exportHistory() {
    const snapshots = getSnapshots();
    const payload = {
        exportedAt: getTimestamp(),
        totalSnapshots: snapshots.length,
        snapshots
    };
    downloadFile(
        `historico-placar-copa-prompts-${getFileTimestamp()}.json`,
        JSON.stringify(payload, null, 2),
        "application/json;charset=utf-8"
    );
}

function normalizeImportedData(payload) {
    const importedData = payload?.data || payload;
    if (!importedData || !Array.isArray(importedData.groups)) {
        throw new Error("Arquivo inválido.");
    }

    importedData.groups.forEach(group => {
        if (!group.id || !group.name || !Array.isArray(group.teams)) {
            throw new Error("Arquivo inválido.");
        }

        group.teams.forEach(teamItem => {
            teamItem.id ||= crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random());
            teamItem.name = String(teamItem.name || "Time sem nome");
            teamItem.goals = clampNumber(teamItem.goals);
            teamItem.post = clampNumber(teamItem.post);
            teamItem.out = clampNumber(teamItem.out);
        });
    });

    importedData.selectedGroupId ||= importedData.groups[0]?.id;
    return importedData;
}

function importJsonFile(file) {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
        try {
            data = normalizeImportedData(JSON.parse(reader.result));
            saveData();
            createSnapshot("import");
            render();
            alert("Dados importados com sucesso.");
        } catch (error) {
            alert(`Não foi possível importar o arquivo: ${error.message}`);
        } finally {
            importJsonInput.value = "";
        }
    });
    reader.readAsText(file);
}

function deleteSelectedTeam() {
    const group = getSelectedGroup();
    const selected = findSelectedTeam();
    if (!selected) return;

    const confirmDelete = confirm(`Excluir o time "${selected.name}" do ${group.name}?`);
    if (!confirmDelete) return;

    group.teams = group.teams.filter(teamItem => teamItem.id !== selected.id);
    saveData();
    createSnapshot("delete-team");
    render();
}

groupFilter.addEventListener("change", () => {
    data.selectedGroupId = groupFilter.value;
    saveData();
    render();
});

teamSelect.addEventListener("change", updateInputsFromSelectedTeam);

document.querySelector("#saveScoreBtn").addEventListener("click", () => {
    updateSelectedTeam({
        goals: goalsInput.value,
        post: postInput.value,
        out: outInput.value
    });
});

document.querySelector("#goalBtn").addEventListener("click", () => {
    const selected = findSelectedTeam();
    updateSelectedTeam({ goals: (selected?.goals || 0) + 1 });
});

document.querySelector("#postBtn").addEventListener("click", () => {
    const selected = findSelectedTeam();
    updateSelectedTeam({ post: (selected?.post || 0) + 1 });
});

document.querySelector("#outBtn").addEventListener("click", () => {
    const selected = findSelectedTeam();
    updateSelectedTeam({ out: (selected?.out || 0) + 1 });
});

document.querySelector("#addTeamBtn").addEventListener("click", () => {
    const name = newTeamName.value.trim();
    if (!name) return;

    getSelectedGroup().teams.push(team(name));
    newTeamName.value = "";
    saveData();
    render();
});

document.querySelector("#deleteTeamBtn").addEventListener("click", deleteSelectedTeam);

document.querySelector("#resetBtn").addEventListener("click", () => {
    const confirmReset = confirm("Tem certeza que deseja restaurar os dados iniciais?");
    if (!confirmReset) return;

    data = structuredCloneSafe(initialData);
    saveData();
    createSnapshot("reset");
    render();
});

document.querySelector("#exportCsvBtn").addEventListener("click", exportCsv);
document.querySelector("#exportJsonBtn").addEventListener("click", exportJson);
document.querySelector("#exportHistoryBtn").addEventListener("click", exportHistory);
document.querySelector("#importJsonBtn").addEventListener("click", () => importJsonInput.click());
importJsonInput.addEventListener("change", () => {
    const [file] = importJsonInput.files;
    if (file) importJsonFile(file);
});

window.addEventListener("storage", event => {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    data = JSON.parse(event.newValue);
    render();
});

if (channel) {
    channel.onmessage = event => {
        if (event.data?.type !== "update") return;
        data = event.data.data;
        saveData(false);
        render();
    };
}

setInterval(() => createSnapshot("auto"), AUTO_SAVE_INTERVAL_MS);
const snapshots = getSnapshots();
if (snapshots.length) {
    autosaveStatus.textContent = `Autosave: último salvamento em ${snapshots.at(-1).savedAt}.`;
}

render();
