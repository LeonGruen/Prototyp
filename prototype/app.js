(() => {
  const { rooms, sampleBusySlots } = window.prototypeData;
  const app = document.querySelector("#app");
  const equipmentOptions = ["Whiteboard", "Display", "Steckdosen", "Stufenloser Zugang"];
  const demoTeamAvailability = [
    [0, 1, 2],
    [0, 1],
    [1, 2],
    [0, 1, 2],
    [0, 1],
    [1, 2],
    [1],
    [0, 1, 2],
  ];
  const roomById = new Map(rooms.map((room) => [room.id, room]));
  const timeToMinutes = (time) => {
    if (!/^\d{2}:\d{2}$/.test(time || "")) return null;
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
  };
  const timeFromMinutes = (minutes) =>
    `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  const buildTimeSlots = (criteria) => {
    const startMinutes = timeToMinutes(criteria.fromTime);
    const endMinutes = timeToMinutes(criteria.untilTime);
    const durationMinutes = Number(criteria.durationHours) * 60;
    if (startMinutes === null || endMinutes === null || durationMinutes < 60 || endMinutes <= startMinutes) return [];

    const slots = [];
    for (let start = startMinutes; start + durationMinutes <= endMinutes; start += durationMinutes) {
      const end = start + durationMinutes;
      const startTime = timeFromMinutes(start);
      const endTime = timeFromMinutes(end);
      slots.push({
        id: `slot-${start}-${end}`,
        start: startTime,
        end: endTime,
        label: `${startTime}–${endTime}`,
      });
    }
    return slots;
  };
  const state = {
    screen: "search",
    criteria: {
      date: dateFromToday(1),
      fromTime: "09:00",
      untilTime: "15:00",
      durationHours: "2",
      groupSize: "4",
      workMode: "focus",
      equipment: [],
    },
    teamAvailability: createTeamAvailability(4, [], buildTimeSlots({
      fromTime: "09:00",
      untilTime: "15:00",
      durationHours: "2",
    })),
    results: [],
    selectedRoomId: null,
    selectedSlotId: null,
    bookingInput: { projectName: "", contactName: "" },
    reservations: [],
    lastReservationId: null,
    searchError: "",
    bookingError: "",
    notice: "",
    cancelConfirmationId: null,
  };
  let reservationCounter = 0;

  function dateFromToday(daysFromToday) {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + daysFromToday);
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
  }

  function createTeamAvailability(size, current = [], slots = []) {
    const slotIds = new Set(slots.map((slot) => slot.id));
    return Array.from({ length: Number(size) }, (_, index) => {
      if (current[index]) {
        return {
          ...current[index],
          slots: current[index].slots.filter((slotId) => slotIds.has(slotId)),
        };
      }
      return {
        name: index === 0 ? "Du" : `Person ${index + 1}`,
        slots: (demoTeamAvailability[index] || [])
          .map((slotIndex) => slots[slotIndex]?.id)
          .filter(Boolean),
      };
    });
  }

  const localDateString = () => {
    const now = new Date();
    return [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");
  };

  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);

  const formatDate = (value, options = { weekday: "long", day: "numeric", month: "long", year: "numeric" }) =>
    new Intl.DateTimeFormat("de-DE", options).format(new Date(`${value}T12:00:00`));

  const formatTimeRange = (start, end) => `${start}–${end} Uhr`;

  const roomName = (room) => `${room.building} · Raum ${room.number}`;
  const hasEquipment = (room, feature) =>
    feature === "Stufenloser Zugang" ? room.accessible : room.equipment.includes(feature);

  const focusFit = (room, criteria) => {
    const reasons = [];
    let score = 0;
    const spareSeats = room.capacity - Number(criteria.groupSize);

    if (criteria.workMode === "focus" && room.quiet) {
      score += 4;
      reasons.push(room.noiseLevel);
    } else if (criteria.workMode === "collaborate" && room.area === "Projektbereich") {
      score += 4;
      reasons.push("Für Austausch geeignet");
    } else if (room.quiet) {
      score += 2;
      reasons.push(room.noiseLevel);
    }

    if (spareSeats <= 1) {
      score += 3;
      reasons.push("Platz passend für euer Team");
    } else if (spareSeats <= 3) {
      score += 2;
      reasons.push(`${room.capacity} Plätze`);
    } else {
      score += 1;
      reasons.push(`Bis ${room.capacity} Plätze`);
    }

    const requestedEquipment = criteria.equipment.length
      ? criteria.equipment
      : criteria.workMode === "collaborate" ? ["Whiteboard", "Display"] : ["Whiteboard"];
    const matchedEquipment = requestedEquipment.filter((item) => hasEquipment(room, item));
    score += matchedEquipment.length;
    if (matchedEquipment.length) reasons.push(...matchedEquipment.map((item) =>
      item === "Stufenloser Zugang" ? "Stufenlos erreichbar" : item));
    if (room.accessible) reasons.push("Stufenlos erreichbar");

    return {
      score,
      label: score >= 8 ? "Top-Fit" : score >= 6 ? "Passt gut" : "Alternative",
      reasons: reasons.slice(0, 3),
    };
  };

  const statusBadge = (status) => {
    const label = status === "confirmed" ? "Bestätigt" : "Storniert";
    return `<span class="status-badge status-${status}">${label}</span>`;
  };

  const reservationConflicts = (roomId, criteria) => {
    const sessionBookings = state.reservations.filter((reservation) => reservation.status === "confirmed");
    const existing = [
      ...sampleBusySlots,
      ...sessionBookings.map((reservation) => ({
        ...reservation,
        start: reservation.start,
        end: reservation.end,
      })),
    ];
    return existing.some((booking) =>
      booking.roomId === roomId
      && booking.date === criteria.date
      && criteria.start < booking.end
      && criteria.end > booking.start);
  };

  const availableRooms = (criteria, slot) => rooms
    .filter((room) =>
      room.capacity >= Number(criteria.groupSize)
      && criteria.equipment.every((feature) => hasEquipment(room, feature))
      && !reservationConflicts(room.id, { ...criteria, start: slot.start, end: slot.end }))
    .map((room) => ({ room, fit: focusFit(room, criteria) }))
    .sort((left, right) => right.fit.score - left.fit.score);

  const sharedTimeSlots = (teamAvailability, slots) => slots.filter((slot) =>
    teamAvailability.length > 0
    && teamAvailability.every((member) => member.slots.includes(slot.id)));

  const searchDraftFromForm = (form) => {
    const formData = new FormData(form);
    const groupSize = String(formData.get("groupSize") || "");
    const memberCount = Number(groupSize);
    const criteria = {
      date: String(formData.get("date") || ""),
      fromTime: String(formData.get("fromTime") || ""),
      untilTime: String(formData.get("untilTime") || ""),
      durationHours: String(formData.get("durationHours") || ""),
      groupSize,
      workMode: String(formData.get("workMode") || "focus"),
      equipment: formData.getAll("equipment").map(String),
    };
    const slots = buildTimeSlots(criteria);
    const currentAvailability = Array.from({ length: memberCount }, (_, index) =>
      index < state.teamAvailability.length
        ? {
          name: state.teamAvailability[index].name,
          slots: formData.getAll(`member-${index}-slots`).map(String),
        }
        : undefined);
    return {
      criteria,
      timeSlots: slots,
      teamAvailability: createTeamAvailability(memberCount, currentAvailability, slots),
    };
  };

  const renderSearch = () => {
    const criteria = state.criteria;
    const timeSlots = buildTimeSlots(criteria);
    app.innerHTML = `
      <section class="intro">
        <div class="intro-copy">
          <p class="eyebrow">Freiraum für eure Ideen</p>
          <h1>Gemeinsame Zeit.<br class="desktop-break"> Passender Raum.</h1>
          <p class="lead">Freiraum findet den Termin, der eurem Team passt – und einen Raum, der zu eurer Projektarbeit passt.</p>
          <div class="usp-chip"><span aria-hidden="true">✦</span> Fokus-Fit statt Raumlotterie</div>
        </div>
        <div class="intro-art" aria-hidden="true">
          <div class="art-window"></div>
          <div class="art-table"></div>
          <div class="art-chair art-chair-one"></div>
          <div class="art-chair art-chair-two"></div>
          <span class="art-plant">✳</span>
        </div>
      </section>

      <section class="search-layout" aria-labelledby="search-title">
        <form class="panel search-panel" id="search-form">
          <div class="panel-heading">
            <div class="step-number">01</div>
            <div>
              <p class="eyebrow">Der erste Schritt</p>
              <h2 id="search-title">Wann möchtet ihr arbeiten?</h2>
            </div>
          </div>
          ${state.searchError ? `<p class="form-error" role="alert">${escapeHtml(state.searchError)}</p>` : ""}
          <div class="form-grid">
            <label class="field field-date">
              <span>Datum</span>
              <input name="date" type="date" min="${escapeHtml(localDateString())}" value="${escapeHtml(criteria.date)}" required>
            </label>
            <label class="field">
              <span>Frühester Beginn</span>
              <input name="fromTime" type="time" min="08:00" max="20:00" step="1800" value="${escapeHtml(criteria.fromTime)}" required>
            </label>
            <label class="field">
              <span>Spätestes Ende</span>
              <input name="untilTime" type="time" min="${escapeHtml(criteria.fromTime)}" max="20:00" step="1800" value="${escapeHtml(criteria.untilTime)}" required>
            </label>
            <label class="field">
              <span>Arbeitsdauer pro Slot</span>
              <select name="durationHours">
                ${[1, 2, 3, 4].map((hours) => `<option value="${hours}" ${Number(criteria.durationHours) === hours ? "selected" : ""}>${hours} ${hours === 1 ? "Stunde" : "Stunden"}</option>`).join("")}
              </select>
            </label>
            <label class="field field-size">
              <span>Wie groß ist euer Team?</span>
              <input name="groupSize" type="number" min="2" max="8" value="${escapeHtml(criteria.groupSize)}" required>
              <small>2 bis 8 Personen im Demo-Team</small>
            </label>
            <label class="field field-mode">
              <span>Woran arbeitet ihr?</span>
              <select name="workMode">
                <option value="focus" ${criteria.workMode === "focus" ? "selected" : ""}>Konzentriert arbeiten</option>
                <option value="collaborate" ${criteria.workMode === "collaborate" ? "selected" : ""}>Gemeinsam diskutieren</option>
              </select>
            </label>
          </div>
          <fieldset class="preference-group equipment-group">
            <legend>Welche Ausstattung ist wichtig?</legend>
            <p class="equipment-help">Wählt alles, was ihr braucht. Die Suche zeigt nur Räume, die diese Anforderungen erfüllen.</p>
            <div class="feature-options">
              ${equipmentOptions.map((option) => `
                <label class="check-option">
                  <input name="equipment" type="checkbox" value="${escapeHtml(option)}" ${criteria.equipment.includes(option) ? "checked" : ""}>
                  <span class="check-box" aria-hidden="true"></span>
                  <span>${escapeHtml(option)}</span>
                </label>`).join("")}
            </div>
          </fieldset>
          <fieldset class="team-poll">
            <legend>Wann kann euer Team?</legend>
            <p class="poll-help">Markiert pro Person passende Zeitfenster. Nur Zeitverfügbarkeit, keine Kalenderdetails.</p>
            ${timeSlots.length ? `<div class="availability-table" role="group" aria-label="Teamverfügbarkeit für mögliche Zeitfenster">
                <div class="availability-row availability-header">
                  <span>Teammitglied</span>
                  ${timeSlots.map((slot) => `<span>${escapeHtml(slot.label)}</span>`).join("")}
                </div>
                ${state.teamAvailability.map((member, index) => `
                  <div class="availability-row">
                    <span class="member-name"><span class="member-avatar">${index === 0 ? "D" : index + 1}</span>${escapeHtml(member.name)}</span>
                    ${timeSlots.map((slot) => `
                      <label class="availability-cell">
                        <input type="checkbox" name="member-${index}-slots" value="${escapeHtml(slot.id)}" ${member.slots.includes(slot.id) ? "checked" : ""}>
                        <span class="check-box" aria-hidden="true"></span>
                        <span class="sr-only">${escapeHtml(member.name)} kann ${escapeHtml(slot.label)} Uhr</span>
                      </label>`).join("")}
                  </div>`).join("")}
            </div>` : `<p class="time-window-error" role="status">Für diese Auswahl gibt es keine passenden Zeitfenster. Prüft Beginn, Ende und Arbeitsdauer.</p>`}
            <p class="poll-disclaimer"><span aria-hidden="true">i</span> Lokale Demo-Abstimmung auf diesem Gerät. Es werden keine echten Teammitglieder eingeladen.</p>
          </fieldset>
          <button class="button button-primary button-wide" type="submit">Freie Räume suchen <span aria-hidden="true">→</span></button>
        </form>

        <aside class="guide-panel">
          <span class="guide-icon" aria-hidden="true">✦</span>
          <p class="eyebrow">So funktioniert's</p>
          <h2>Ein Raum, der zu euch passt</h2>
          <ol class="guide-list">
            <li><span>1</span><p>Findet ein Zeitfenster, das eurem ganzen Team passt.</p></li>
            <li><span>2</span><p>Vergleicht Räume nach Ruhe, Platz und Ausstattung.</p></li>
            <li><span>3</span><p>Seht, warum ein Raum gut zu eurem Projekt passt.</p></li>
          </ol>
          <div class="guide-note"><strong>Privat nach Plan</strong><p>Für den Abgleich werden nur Zeitfenster geteilt – keine Kalendertermine oder persönlichen Details.</p></div>
        </aside>
      </section>`;
  };

  const renderRoomCard = (recommendation, slot) => {
    const { room, fit } = recommendation;
    return `
    <article class="room-card">
      <div class="room-card-top">
        <div class="room-symbol" aria-hidden="true">${room.quiet ? "◌" : "⌂"}</div>
        <div class="room-card-badges">
          <span class="availability"><span aria-hidden="true"></span> Frei im Zeitfenster</span>
          <span class="fit-badge ${fit.label === "Top-Fit" ? "fit-top" : ""}">${escapeHtml(fit.label)}</span>
        </div>
      </div>
      <p class="eyebrow">${escapeHtml(room.building)} · ${escapeHtml(room.floor)}</p>
      <h3>Raum ${escapeHtml(room.number)}</h3>
      <p class="room-description">${escapeHtml(room.description)}</p>
      <div class="room-facts">
        <span><b aria-hidden="true">♙</b> ${room.capacity} Plätze · passend für ${escapeHtml(state.criteria.groupSize)} Personen</span>
        <span><b aria-hidden="true">◉</b> ${escapeHtml(room.noiseLevel)}</span>
      </div>
      <div class="tag-list">${room.equipment.map((item) => `<span class="tag">${escapeHtml(item)}</span>`).join("")}</div>
      <div class="fit-reasons"><strong>Warum passt er?</strong><span>${fit.reasons.map(escapeHtml).join(" · ")}</span></div>
      <div class="room-location"><span aria-hidden="true">⌖</span><span>${escapeHtml(room.landmark)} · ${room.accessible ? "stufenlos" : "nicht stufenlos"}</span></div>
      <button class="button button-secondary button-wide" type="button" data-action="choose-room" data-id="${escapeHtml(room.id)}" data-slot-id="${escapeHtml(slot.id)}">Diesen Raum wählen <span aria-hidden="true">→</span></button>
    </article>`;
  };

  const renderResults = () => {
    const criteria = state.criteria;
    const timeSlots = buildTimeSlots(criteria);
    const roomCount = state.results.reduce((total, result) => total + result.rooms.length, 0);
    app.innerHTML = `
      <div class="page-topline">
        <button class="back-link" type="button" data-action="back-to-search"><span aria-hidden="true">←</span> Suche ändern</button>
        <button class="text-button" type="button" data-action="my-reservations">Meine Reservierungen</button>
      </div>
      <section class="results-heading">
        <p class="eyebrow">Eure Suche</p>
        <h1>${roomCount ? "Hier könnt ihr zusammenkommen." : "Noch kein gemeinsamer Treffer."}</h1>
        <p class="lead">${escapeHtml(formatDate(criteria.date))} · ${escapeHtml(criteria.groupSize)} Personen · ${criteria.workMode === "focus" ? "konzentriertes Arbeiten" : "gemeinsamer Austausch"}</p>
      </section>
      <div class="results-summary"><span><strong>${state.results.length}</strong> gemeinsame ${state.results.length === 1 ? "Zeit" : "Zeiten"} · <strong>${roomCount}</strong> passende ${roomCount === 1 ? "Raumoption" : "Raumoptionen"}</span><span class="demo-caption">Fokus-Fit: Arbeitsmodus, Ruhe, Teamgröße & Ausstattung</span></div>
      ${roomCount
        ? state.results.map((result) => {
          const slot = timeSlots.find((item) => item.id === result.slotId);
          return `
            <section class="slot-results" aria-labelledby="slot-${escapeHtml(result.slotId)}">
              <div class="slot-heading">
                <div><p class="eyebrow">Alle ${criteria.groupSize} Teammitglieder können</p><h2 id="slot-${escapeHtml(result.slotId)}">${escapeHtml(slot.label)} Uhr</h2></div>
                <span>${result.rooms.length} ${result.rooms.length === 1 ? "Raum frei" : "Räume frei"}</span>
              </div>
              <div class="room-grid">${result.rooms.map((recommendation) => renderRoomCard(recommendation, slot)).join("")}</div>
            </section>`;
        }).join("")
        : `<section class="empty-state">
            <span class="empty-illustration" aria-hidden="true">⌂</span>
            <h2>Es gibt noch keine gemeinsame Zeit mit freiem Raum</h2>
            <p>Ändert die Teamverfügbarkeit oder eure Anforderungen. Vielleicht findet ihr dann einen Slot, an dem alle können und ein passender Raum frei ist.</p>
            <button class="button button-primary" type="button" data-action="back-to-search">Suchangaben ändern</button>
          </section>`}
    `;
  };

  const renderBooking = () => {
    const room = roomById.get(state.selectedRoomId);
    const slot = buildTimeSlots(state.criteria).find((item) => item.id === state.selectedSlotId);
    if (!room) {
      state.screen = "results";
      return renderResults();
    }
    if (!slot) {
      state.screen = "results";
      return renderResults();
    }
    const criteria = state.criteria;
    app.innerHTML = `
      <div class="page-topline">
        <button class="back-link" type="button" data-action="back-to-results"><span aria-hidden="true">←</span> Zur Raumauswahl</button>
        <button class="text-button" type="button" data-action="my-reservations">Meine Reservierungen</button>
      </div>
      <section class="results-heading booking-heading">
        <p class="eyebrow">Fast geschafft</p>
        <h1>Reservierung vorbereiten</h1>
        <p class="lead">Prüft eure Angaben und ergänzt, woran ihr gemeinsam arbeitet.</p>
      </section>
      ${state.bookingError ? `<p class="form-error booking-error" role="alert">${escapeHtml(state.bookingError)}</p>` : ""}
      <div class="booking-layout">
        <form class="panel booking-form" id="booking-form">
          <div class="panel-heading">
            <div class="step-number">03</div>
            <div><p class="eyebrow">Eure Angaben</p><h2>Wer reserviert den Raum?</h2></div>
          </div>
          <label class="field">
            <span>Projekt oder Arbeitstitel</span>
            <input name="projectName" type="text" maxlength="80" placeholder="z. B. Semesterprojekt Mobilitäts-App" value="${escapeHtml(state.bookingInput.projectName)}" required>
          </label>
          <label class="field">
            <span>Kontaktperson</span>
            <input name="contactName" type="text" maxlength="60" placeholder="Vor- und Nachname" value="${escapeHtml(state.bookingInput.contactName)}" required>
            <small>Nur für diese beispielhafte Reservierung.</small>
          </label>
          <button class="button button-primary button-wide" type="submit">Reservierung bestätigen <span aria-hidden="true">→</span></button>
          <p class="privacy-note">Keine Anmeldung nötig. Die Angaben bleiben in dieser Sitzung.</p>
        </form>
        <aside class="booking-summary">
          <p class="eyebrow">Eure Auswahl</p>
          <h2>${escapeHtml(roomName(room))}</h2>
          <span class="quiet-label">${room.quiet ? `Ruhiger Bereich · ${escapeHtml(room.noiseLevel)}` : "Projektbereich · Austausch möglich"}</span>
          <p class="booking-location"><strong>So findet ihr hin</strong><br>${escapeHtml(room.floor)} · ${escapeHtml(room.landmark)}${room.accessible ? " · stufenlos erreichbar" : " · nicht stufenlos erreichbar"}</p>
          <dl>
            <div><dt>Datum</dt><dd>${escapeHtml(formatDate(criteria.date))}</dd></div>
            <div><dt>Zeit</dt><dd>${escapeHtml(formatTimeRange(slot.start, slot.end))}</dd></div>
            <div><dt>Team</dt><dd>${escapeHtml(criteria.groupSize)} Personen</dd></div>
            <div><dt>Ausstattung</dt><dd>${room.equipment.map(escapeHtml).join(", ")}</dd></div>
          </dl>
          <p class="availability-note ${state.bookingError ? "availability-warning" : ""}"><span aria-hidden="true">${state.bookingError ? "!" : "✓"}</span> ${state.bookingError ? "Verfügbarkeit muss erneut geprüft werden" : "Raum zum gewählten Zeitpunkt verfügbar"}</p>
        </aside>
      </div>`;
  };

  const renderSuccess = () => {
    const reservation = state.reservations.find((item) => item.id === state.lastReservationId);
    if (!reservation) {
      state.screen = "search";
      return renderSearch();
    }
    const room = roomById.get(reservation.roomId);
    app.innerHTML = `
      <section class="success-panel">
        <div class="success-check" aria-hidden="true">✓</div>
        <p class="eyebrow">Bestätigt</p>
        <h1>Euer Freiraum ist reserviert.</h1>
        <p class="lead">Ihr könnt jetzt gemeinsam planen und euch auf eure Projektarbeit konzentrieren.</p>
        <div class="success-details">
          <div><span>Raum</span><strong>${escapeHtml(roomName(room))}</strong></div>
          <div><span>Wegbeschreibung</span><strong>${escapeHtml(room.floor)} · ${escapeHtml(room.landmark)}</strong></div>
          <div><span>Datum</span><strong>${escapeHtml(formatDate(reservation.date))}</strong></div>
          <div><span>Zeit</span><strong>${escapeHtml(formatTimeRange(reservation.start, reservation.end))}</strong></div>
          <div><span>Projekt</span><strong>${escapeHtml(reservation.projectName)}</strong></div>
        </div>
        <div class="success-actions">
          <button class="button button-primary" type="button" data-action="my-reservations">Meine Reservierungen</button>
          <button class="button button-secondary" type="button" data-action="search">Weiteren Raum finden</button>
        </div>
        <p class="privacy-note">Diese Bestätigung ist Teil des Prototyps und gilt nicht als echte Raumreservierung.</p>
      </section>`;
  };

  const renderMyReservations = () => {
    const sortedReservations = [...state.reservations].sort((left, right) =>
      `${left.date}${left.start}`.localeCompare(`${right.date}${right.start}`));
    app.innerHTML = `
      <div class="page-topline">
        <button class="back-link" type="button" data-action="search"><span aria-hidden="true">←</span> Raum finden</button>
      </div>
      <section class="results-heading">
        <p class="eyebrow">Eure Planung</p>
        <h1>Meine Reservierungen</h1>
        <p class="lead">Hier seht ihr die Buchungen, die ihr in dieser Sitzung angelegt habt.</p>
      </section>
      ${state.notice ? `<p class="success-notice" role="status">${escapeHtml(state.notice)}</p>` : ""}
      ${sortedReservations.length ? `<div class="reservation-list">${sortedReservations.map((reservation) => {
        const room = roomById.get(reservation.roomId);
        const confirming = state.cancelConfirmationId === reservation.id;
        return `
          <article class="reservation-card ${reservation.status === "cancelled" ? "reservation-cancelled" : ""}">
            <div class="reservation-date"><span>${escapeHtml(formatDate(reservation.date, { month: "short" }).replace(".", ""))}</span><strong>${escapeHtml(formatDate(reservation.date, { day: "2-digit" }))}</strong></div>
            <div class="reservation-copy">
              <div class="reservation-title"><div><p class="eyebrow">${escapeHtml(reservation.projectName)}</p><h2>${escapeHtml(roomName(room))}</h2></div>${statusBadge(reservation.status)}</div>
              <p>${escapeHtml(formatDate(reservation.date))} · ${escapeHtml(formatTimeRange(reservation.start, reservation.end))} · ${escapeHtml(reservation.groupSize)} Personen</p>
              ${confirming ? `<div class="cancel-confirm" role="group" aria-label="Stornierung bestätigen"><span>Reservierung wirklich stornieren?</span><button class="text-button" type="button" data-action="confirm-cancel" data-id="${escapeHtml(reservation.id)}">Ja, stornieren</button><button class="text-button subdued" type="button" data-action="dismiss-cancel">Doch nicht</button></div>` : ""}
            </div>
            ${reservation.status === "confirmed" && !confirming ? `<button class="button button-quiet cancel-button" type="button" data-action="start-cancel" data-id="${escapeHtml(reservation.id)}">Stornieren</button>` : ""}
          </article>`;
      }).join("")}</div>` : `
        <section class="empty-state">
          <span class="empty-illustration" aria-hidden="true">▤</span>
          <h2>Noch nichts reserviert</h2>
          <p>Wenn ihr einen Raum reserviert habt, findet ihr hier Zeit, Ort und Projektangaben.</p>
          <button class="button button-primary" type="button" data-action="search">Freien Raum suchen</button>
        </section>`}
      <p class="session-note">Reservierungen werden nur während dieser Browser-Sitzung gespeichert.</p>`;
  };

  const validateCriteria = (criteria) => {
    if (!criteria.date || criteria.date < localDateString()) return "Bitte wählt ein Datum ab heute.";
    const fromMinutes = timeToMinutes(criteria.fromTime);
    const untilMinutes = timeToMinutes(criteria.untilTime);
    if (fromMinutes === null || untilMinutes === null || untilMinutes <= fromMinutes) return "Das späteste Ende muss nach dem frühesten Beginn liegen.";
    if (![1, 2, 3, 4].includes(Number(criteria.durationHours))) return "Wählt eine Arbeitsdauer zwischen 1 und 4 Stunden.";
    if (buildTimeSlots(criteria).length === 0) return "Der gewählte Zeitraum ist kürzer als eure Arbeitsdauer.";
    if (!Number.isInteger(Number(criteria.groupSize)) || Number(criteria.groupSize) < 2) return "Gebt eine Gruppengröße von mindestens 2 Personen ein.";
    if (Number(criteria.groupSize) > 8) return "Im Prototyp können Teams mit höchstens 8 Personen abgeglichen werden.";
    return "";
  };

  const render = () => {
    if (state.screen === "results") renderResults();
    else if (state.screen === "booking") renderBooking();
    else if (state.screen === "success") renderSuccess();
    else if (state.screen === "reservations") renderMyReservations();
    else renderSearch();
    app.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  document.querySelector(".primary-nav").addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    state.screen = button.dataset.action === "my-reservations" ? "reservations" : "search";
    state.searchError = "";
    state.notice = "";
    state.cancelConfirmationId = null;
    render();
  });

  app.addEventListener("change", (event) => {
    if (!["date", "fromTime", "untilTime", "durationHours", "groupSize"].includes(event.target.name)) return;
    const form = document.querySelector("#search-form");
    const size = Number(event.target.name === "groupSize" ? event.target.value : form?.querySelector('[name="groupSize"]')?.value);
    if (!form || !Number.isInteger(size) || size < 2 || size > 8) return;
    const draft = searchDraftFromForm(form);
    state.criteria = draft.criteria;
    state.teamAvailability = draft.teamAvailability;
    state.searchError = "";
    renderSearch();
    document.querySelector(`[name="${event.target.name}"]`)?.focus();
  });

  app.addEventListener("submit", (event) => {
    if (event.target.id === "search-form") {
      event.preventDefault();
      const draft = searchDraftFromForm(event.target);
      const { criteria, teamAvailability, timeSlots } = draft;
      const error = validateCriteria(criteria);
      state.criteria = criteria;
      state.teamAvailability = teamAvailability;
      state.searchError = error;
      if (error) {
        state.screen = "search";
        render();
        return;
      }
      state.results = sharedTimeSlots(teamAvailability, timeSlots)
        .map((slot) => ({
          slotId: slot.id,
          rooms: availableRooms(criteria, slot),
        }))
        .filter((result) => result.rooms.length > 0);
      state.screen = "results";
      state.notice = "";
      render();
    }

    if (event.target.id === "booking-form") {
      event.preventDefault();
      const formData = new FormData(event.target);
      state.bookingInput = {
        projectName: String(formData.get("projectName") || "").trim(),
        contactName: String(formData.get("contactName") || "").trim(),
      };
      if (!state.bookingInput.projectName || !state.bookingInput.contactName) {
        state.bookingError = "Bitte ergänzt Projektname und Kontaktperson.";
        render();
        return;
      }
      const room = roomById.get(state.selectedRoomId);
      const slot = buildTimeSlots(state.criteria).find((item) => item.id === state.selectedSlotId);
      if (!room || !slot || reservationConflicts(room.id, { ...state.criteria, start: slot.start, end: slot.end }) || room.capacity < Number(state.criteria.groupSize)) {
        state.bookingError = "Dieser Raum ist für die gewählte Zeit nicht mehr verfügbar. Bitte sucht einen anderen Raum oder Zeitraum.";
        render();
        return;
      }

      const reservation = {
        id: `reservation-${Date.now()}-${++reservationCounter}`,
        roomId: room.id,
        date: state.criteria.date,
        start: slot.start,
        end: slot.end,
        groupSize: Number(state.criteria.groupSize),
        projectName: state.bookingInput.projectName,
        contactName: state.bookingInput.contactName,
        status: "confirmed",
      };
      state.reservations.push(reservation);
      state.lastReservationId = reservation.id;
      state.bookingError = "";
      state.screen = "success";
      render();
    }
  });

  app.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    switch (button.dataset.action) {
      case "search":
        state.screen = "search";
        state.searchError = "";
        state.notice = "";
        render();
        break;
      case "back-to-search":
        state.screen = "search";
        state.searchError = "";
        render();
        break;
      case "my-reservations":
        state.screen = "reservations";
        state.notice = "";
        state.cancelConfirmationId = null;
        render();
        break;
      case "choose-room":
        state.selectedRoomId = button.dataset.id;
        state.selectedSlotId = button.dataset.slotId;
        state.bookingInput = { projectName: "", contactName: "" };
        state.bookingError = "";
        state.screen = "booking";
        render();
        break;
      case "back-to-results":
        state.screen = "results";
        render();
        break;
      case "start-cancel":
        state.cancelConfirmationId = button.dataset.id;
        render();
        break;
      case "dismiss-cancel":
        state.cancelConfirmationId = null;
        render();
        break;
      case "confirm-cancel": {
        const reservation = state.reservations.find((item) => item.id === button.dataset.id);
        if (reservation && reservation.status === "confirmed") {
          reservation.status = "cancelled";
          state.notice = `${roomName(roomById.get(reservation.roomId))} wurde für dieses Zeitfenster freigegeben.`;
        }
        state.cancelConfirmationId = null;
        render();
        break;
      }
    }
  });

  render();
})();
