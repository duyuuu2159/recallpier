function pierIcon(name, size = 20) {
  const icons = {
    study:'<path d="m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
    library:'<path d="M4 4v16M8 4v16M12 7v13M15 4l5 16M3 7h2m2 10h2"/>',
    forecast:'<path d="M3 4v16h18M8 15V9m5 6V4m5 11v-4"/>',
    globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
    import:'<path d="M12 15V3m-5 7 5 5 5-5M4 14v4q0 2 2 2h12q2 0 2-2v-4"/>',
    export:'<path d="M12 15V3M7 8l5-5 5 5M4 14v4q0 2 2 2h12q2 0 2-2v-4"/>',
    up:'<path d="m6 15 6-6 6 6"/>', down:'<path d="m6 9 6 6 6-6"/>',
    right:'<path d="m9 6 6 6-6 6"/>', left:'<path d="m15 6-6 6 6 6"/>',
    arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4m8-4v4M3 10h18M8 15h2"/>',
    sun:'<path d="M2 18h20M8 21h8M6 16a6 6 0 0 1 12 0M3 9l2 1M7 5l1 2m4-4v2m5 0-1 2m5 2-2 1"/>',
    undo:'<path d="M9 5 3 11l6 6m-6-6h10q7 0 7 7v1"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    close:'<path d="M6 6l12 12M6 18 18 6"/>',
    edit:'<path d="m4 16 12-12a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-5 1zM14 6l4 4M4 16l4 4"/>',
    check:'<path d="m4 12 5 5L20 6"/>',
    star:'<path d="m12 2 3.1 6.4 7 .9-5.1 5 .9 7-5.9-3.4-5.9 3.4.9-7-5.1-5 7-.9z"/>',
    keyboard:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8"/>',
    flip:'<path d="M3 11a9 9 0 0 1 15-6l3 3m0-5v5h-5M21 13a9 9 0 0 1-15 6l-3-3m0 5v-5h5"/>',
    filter:'<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.4"/><circle cx="15" cy="17" r="2.4"/>',
    tag:'<path d="M3 4v7l10 10 8-8L11 3H4z"/><circle cx="8" cy="8" r="1"/>',
    file:'<path d="M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4"/>',
    trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15m-9 5v6m4-6v6"/>',
    search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.2"/>',
    pack:'<path d="m3 7 9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M8 4l9 5"/>',
    print:'<path d="M7 8V3h10v5M6 18H3V8h18v10h-3M6 14h12v7H6zm11-3h1"/>',
    disk:'<path d="M4 4h13l3 3v13H4zM8 4v6h7V4M8 20v-6h8v6"/>',
    cloud:'<path d="M4 13a5 5 0 0 1 3-9 5 5 0 0 1 9 2 5 5 0 0 1 3 9M8 16l3 3 5-6"/>',
    book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
    wave:'<path d="M2 8q2-2 5 0t5 0 5 0 5 0M2 13q2-2 5 0t5 0 5 0 5 0M2 18q2-2 5 0t5 0 5 0 5 0"/>'
  };
  return '<svg aria-hidden="true" width="' + size + '" height="' + size +
    '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">' + icons[name] + '</svg>';
}
