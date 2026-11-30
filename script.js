// Selle JavaScripti faili autor on Karel Mändar

// faili asukoht
const CSV_FILE = "Andmebaas.csv";

// loeb faili
function loeCSV(tekst) {
    let read = [];
    let rida = [];
    let lahter = "";
    let jutumargid = false;

    for (let i = 0; i < tekst.length; i++) {
        let mark = tekst[i];

        if (mark === '"') {
            if (jutumargid && tekst[i + 1] === '"') {
                lahter += '"';
                i++;
            } else {
                jutumargid = !jutumargid;
            }
        } else if (mark === "," && !jutumargid) {
            rida.push(lahter.trim());
            lahter = "";
        } else if ((mark === "\n" || mark === "\r") && !jutumargid) {
            if (mark === "\r" && tekst[i + 1] === "\n") i++;

            rida.push(lahter.trim());

            if (rida.some(vaartus => vaartus !== "")) {
                read.push(rida);
            }

            rida = [];
            lahter = "";
        } else {
            lahter += mark;
        }
    }

    if (lahter !== "" || rida.length > 0) {
        rida.push(lahter.trim());
        if (rida.some(vaartus => vaartus !== "")) read.push(rida);
    }

    let pealkirjad = read[0].map(pealkiri =>
        pealkiri.replace(/^\uFEFF/, "").trim()
    );

    return read.slice(1).map(andmed => {
        let inimene = {};

        pealkirjad.forEach((pealkiri, i) => {
            inimene[pealkiri] = andmed[i] || "";
        });

        return inimene;
    });
}


async function laeAndmed() {
    let vastus = await fetch(CSV_FILE);

    if (!vastus.ok) {
        throw new Error("Andmebaas.csv faili ei leitud.");
    }

    let baitid = await vastus.arrayBuffer();
    let tekst = new TextDecoder("windows-1252").decode(baitid);

    return loeCSV(tekst);
}

// lisab rippmenüüsse CSV-failis olevad struktuuriüksused
function lisaStruktuuriuhikud(oppejoud) {
    let valik = document.getElementById("faculty");

    if (!valik) return;

    let uhikud = new Set();

    oppejoud.forEach(inimene => {
        let osad = (inimene["Struktuuriüksus"] || "").split(";");

        osad.forEach(uhik => {
            uhik = uhik.trim();

            if (uhik !== "" && uhik !== "-") {
                uhikud.add(uhik);
            }
        });
    });

    [...uhikud].sort((a, b) => a.localeCompare(b, "et")).forEach(uhik => {
        let option = document.createElement("option");
        option.value = uhik;
        option.textContent = uhik;
        valik.appendChild(option);
    });
}

// uhe inimese andmed
function kuvaInimene(inimene, tulemused) {
    let kaart = document.createElement("div");
    kaart.className = "card result-card";

    let nimi = document.createElement("h2");
    nimi.textContent = inimene["Nimi"];
    kaart.appendChild(nimi);
    let email = inimene["E-posti aadress"];

    if (email && email !== "-") {
        let p = document.createElement("p");
        p.append("E-post: ");

        let link = document.createElement("a");
        link.href = "mailto:" + email;
        link.textContent = email;

        p.appendChild(link);
        kaart.appendChild(p);
    }

    lisaRida(kaart, "Telefon", inimene["Telefoninumber"]);
    lisaRida(kaart, "Ametikoht", inimene["Ametikoht"]);
    lisaRida(kaart, "Kraad", inimene["Kraad"]);
    lisaRida(kaart, "Aadress", inimene["Aadress"]);
    lisaRida(kaart, "Ruum", inimene["Ruum"]);
    lisaRida(kaart, "Struktuuriüksus", inimene["Struktuuriüksus"]);
    lisaRida(kaart, "Allüksus", inimene["Allüksus"]);


    tulemused.appendChild(kaart);
    tulemused.appendChild(document.createElement("hr"))
    tulemused.appendChild(document.createElement("br"));
}


function lisaRida(koht, pealkiri, sisu) {
    if (sisu && sisu !== "-") {
        let p = document.createElement("p");
        p.textContent = pealkiri + ": " + sisu;
        koht.appendChild(p);
    }
}

// kaivitab otsingu
async function otsi() {
    try {
        let oppejoud = await laeAndmed();

        lisaStruktuuriuhikud(oppejoud);

        let tulemused = document.getElementById("results");

        if (!tulemused) return;

        let parameetrid = new URLSearchParams(window.location.search);
        let sona = (parameetrid.get("q") || "").toLowerCase();
        let struktuuriuhik = parameetrid.get("faculty") || "";

        let leitud = oppejoud.filter(inimene => {
            let koguTekst = Object.values(inimene).join(" ").toLowerCase();

            let sobibSona = koguTekst.includes(sona);

            let uhikud = (inimene["Struktuuriüksus"] || "").split(";")
                .map(uhik => uhik.trim());

            let sobibUhik =
                struktuuriuhik === "" || uhikud.includes(struktuuriuhik);

            return sobibSona && sobibUhik;
        });

        document.getElementById("search-info").textContent =
            "Leitud tulemusi: " + leitud.length;

        if (leitud.length === 0) {
            tulemused.textContent = "Sobivaid õppejõude ei leitud.";
        } else {
            leitud.forEach(inimene => kuvaInimene(inimene, tulemused));
        }

    } catch (viga) {
        let info = document.getElementById("search-info");

        if (info) {
            info.textContent = viga.message;
        } else {
            alert(viga.message);
        }
    }
}

otsi();
