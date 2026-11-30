(() => {
  const dateFromToday = (daysFromToday) => {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + daysFromToday);
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
  };

  const rooms = [
    {
      id: "a-104",
      building: "Haus A",
      number: "1.04",
      floor: "Erdgeschoss",
      capacity: 4,
      area: "Ruhige Arbeitszone",
      description: "Kleiner, geschlossener Raum für konzentrierte Projektarbeit.",
      quiet: true,
      equipment: ["Whiteboard", "Steckdosen"],
      noiseLevel: "Sehr ruhig",
      landmark: "Gegenüber der Bibliothek",
      accessible: true,
    },
    {
      id: "a-205",
      building: "Haus A",
      number: "2.05",
      floor: "2. Obergeschoss",
      capacity: 6,
      area: "Ruhige Arbeitszone",
      description: "Heller Gruppenraum mit Platz zum gemeinsamen Planen.",
      quiet: true,
      equipment: ["Whiteboard", "Display", "Steckdosen"],
      noiseLevel: "Ruhig",
      landmark: "Neben dem Lernzentrum",
      accessible: true,
    },
    {
      id: "b-212",
      building: "Haus B",
      number: "2.12",
      floor: "2. Obergeschoss",
      capacity: 10,
      area: "Projektbereich",
      description: "Großer Raum für Teams, die gemeinsam präsentieren oder bauen.",
      quiet: false,
      equipment: ["Display", "Steckdosen"],
      noiseLevel: "Gesprächsbereich",
      landmark: "Am Ende des Hauptflurs",
      accessible: true,
    },
    {
      id: "c-018",
      building: "Haus C",
      number: "0.18",
      floor: "Erdgeschoss",
      capacity: 8,
      area: "Ruhige Arbeitszone",
      description: "Abgeschirmter Raum für längere Arbeitsphasen in kleinen Teams.",
      quiet: true,
      equipment: ["Whiteboard", "Steckdosen"],
      noiseLevel: "Sehr ruhig",
      landmark: "Links vom Innenhof",
      accessible: false,
    },
  ];

  const sampleBusySlots = [
    { id: "sample-1", roomId: "a-104", date: dateFromToday(1), start: "09:00", end: "12:00" },
    { id: "sample-2", roomId: "a-205", date: dateFromToday(1), start: "11:00", end: "13:00" },
    { id: "sample-3", roomId: "b-212", date: dateFromToday(1), start: "14:00", end: "16:00" },
    { id: "sample-4", roomId: "c-018", date: dateFromToday(2), start: "10:00", end: "12:00" },
  ];

  window.prototypeData = { rooms, sampleBusySlots };
})();
