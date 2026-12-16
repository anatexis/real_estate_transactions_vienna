'use strict';
(() => {
  const get=id=>document.getElementById(id);

  const I18N={
    de:{
      htmlLang:'de-AT',
      docTitle:(a,b)=>`Kaufpreiskarte Wien · Grundstücke ${a}–${b}`,
      brand:'Kaufpreiskarte <b>Wien</b>',
      brandTitle:'Startansicht',
      about:'Daten und Quellen',
      close:'Schließen',
      mapAria:'Wien. Mit Pfeiltasten verschieben und mit Plus oder Minus zoomen. Grundstücke können auch über die Liste gewählt werden.',
      mapPaneAria:'Stadtplan',
      panelAria:'Preissuche',
      home:'Ganz Wien anzeigen',
      zoomIn:'Vergrößern',
      zoomOut:'Verkleinern',
      searchPlaceholder:'Adresse, Straße, KG oder Grundstücksnummer',
      clearSearch:'Suche löschen',
      chartPricesTitle:m=>`Preisentwicklung (${m})`,
      chartCountTitle:'Verkäufe pro Jahr',
      chartModePrice:'Preise',
      chartModeCount:'Anzahl',
      peak:'Peak',
      vsVienna:'vs. Wien',
      vienna:'Wien',
      reset:'Alle Jahre',
      play:'Zeitreise',
      pause:'Pause',
      playAriaStart:'Zeitreise starten',
      playAriaStop:'Zeitreise pausieren',
      modeSingle:'Einzeljahr',
      modeWin5:'5 Jahre',
      modeCum:'Bis Jahr',
      playModeTitle:'Zeitreise-Modus',
      speedTitle:'Abspielgeschwindigkeit',
      fromAria:'Ab Kaufjahr',
      toAria:'Bis Kaufjahr',
      modeBars:'Preistürme',
      modeFlat:'Flächen',
      metric:{median:'Median',mean:'Ø',max:'Max',sqm:'€/m²',growth:'Anstieg %'},
      metricFull:{median:'Median',mean:'Durchschnitt',max:'Maximum',sqm:'Median €/m²',growth:'Preisanstieg %'},
      rampPrice:['≤ 50k €','300k €','1,5 Mio.','10+ Mio. €'],
      rampSqm:['≤ 100 €/m²','500 €/m²','2.000 €/m²','10k+ €/m²'],
      rampGrowth:['0 %','+150 %','+500 %','+1.500 %+'],
      actorsLabel:'Beteiligte',
      roleBuyer:'Käufer',
      roleSeller:'Verkäufer',
      roleEither:'Beide',
      actorHelp:'Erklärung zu Rolle & Gruppen',
      actorAll:'Alle',
      activeFilterPrefix:'Filter aktiv',
      roles:{
        buyer:{title:'Käufer (Erwerber)',desc:'Zeigt nur Verkäufe, bei denen die gewählte Gruppe die Liegenschaft gekauft hat.'},
        seller:{title:'Verkäufer (Veräußerer)',desc:'Zeigt nur Verkäufe, bei denen die gewählte Gruppe die Liegenschaft verkauft hat.'},
        either:{title:'Beide (Käufer oder Verkäufer)',desc:'Zeigt alle Verkäufe, bei denen die gewählte Gruppe entweder gekauft oder verkauft hat.'}
      },
      actorHelpOverview:'Wähle zuerst die Rolle (Käufer, Verkäufer oder Beide) und danach eine Gruppe. Beispiel: „Käufer“ + „Privatrechtl.“ zeigt alle Käufe durch Unternehmen/Investoren; „Verkäufer“ + „Privat“ zeigt alle Verkäufe von Privatpersonen.',
      actors:{
        1:{short:'Privat',title:'Privatpersonen (Code 9)',desc:'Natürliche Personen als private Käufer:innen bzw. Verkäufer:innen.'},
        2:{short:'Privatrechtl.',title:'Juristische Personen des Privatrechts (Code 8)',desc:'Unternehmen und private Gesellschaften (z. B. GmbH, AG, KG, OG, Privatstiftungen, Immobilieninvestoren).'},
        3:{short:'Gemeinnützig',title:'Gemeinnützige Bauvereinigungen (Code 3)',desc:'Wohnbaugenossenschaften und gemeinnützige Bauträger (z. B. für geförderten Wohnbau).'},
        4:{short:'Öffentlich',title:'Öffentliche Hand (Codes 1, 2, 4–7, 10–14)',desc:'Gebietskörperschaften und öffentliche Einrichtungen (z. B. Stadt Wien, Bund, Länder, Wiener Stadtwerke, ÖBB).'},
        0:{short:'Sonstige',title:'Sonstige / Bescheid (Code 13 u. a.)',desc:'Bescheidadressaten (z. B. Bauplatzschaffung nach Bauordnung) oder ohne Angabe.'}
      },
      tabAreas:'Gebiete',
      tabRepeat:'Mehrfachverkäufe',
      tabTop:'Top-Deals',
      repeatSortCount:'Öfteste',
      repeatSortGrowth:'Stärkster Anstieg',
      repeatMapOnly:'Nur Mehrfach auf Karte',
      repeatTitle:'Mehrfachverkäufe',
      repeatSub:(n,m)=>`${n} Grundstücke mit ≥ 2 Einträgen (${m} in versch. Jahren)`,
      topTitle:'Höchste Kaufpreise',
      topSub:n=>`Top ${n} Einzeltransaktionen im gewählten Filter`,
      records:'Einträge',
      salesShort:'Verkäufe',
      parcels:'Grundstücke',
      areas:'Gebieten',
      areasTitle:'Katastralgemeinden',
      searchTitle:'Suchergebnisse',
      matchesPeriod:n=>`${n} Treffer im gewählten Filter`,
      noMatches:'Keine Treffer. Ändere Zeitraum oder Filter oder suche nach Adresse (z. B. „Mühlweg 13“) bzw. Grundstücksnummer („1002 .14/4“).',
      street:'Straße',
      address:'Adresse',
      parcel:'Grundstück',
      parcelNo:'Nr.',
      kg:'KG',
      back:'Zurück',
      showList:'Liste anzeigen',
      showMap:'Karte anzeigen',
      latestPrice:'Letzter erfasster Preis · ',
      entriesInYear:'Einträge im Jahr ',
      pricesInPeriod:'Preise im gewählten Filter',
      shareLink:'Teilen',
      shareCopied:'Kopiert!',
      cadastreArea:a=>`Aktuelle Katasterfläche (BEV): ca. ${a}`,
      areaMismatch:(hist,cad,nr,per)=>`<b>Hinweis zur Grundstücksgröße:</b> Der historische Verkauf betraf <b>${hist}</b>${per?' ('+per+')':''}, die heutige Katasterfläche von Nr. ${nr} beträgt nur noch ca. <b>${cad}</b>. Das Grundstück wurde nach dem Verkauf vermutlich geteilt/parzelliert oder der Kauf umfasste mehrere Parzellen.`,
      areaMismatchLarger:(hist,cad,nr,per)=>`<b>Hinweis zur Grundstücksgröße:</b> Der historische Verkauf betraf <b>${hist}</b>${per?' ('+per+')':''}, die heutige Katasterfläche von Nr. ${nr} beträgt ca. <b>${cad}</b> (Grundstücksgrenzen wurden seither vermutlich zusammengelegt oder geändert).`,
      detailNotice:'Ein Betrag kann sich auf mehrere Grundstücke oder Anteile beziehen. Heutige Grundstücksgrenzen und Hausadressen können von den damaligen abweichen.',
      clickForDetails:'Klicken für Details & Adresse',
      addrPending:'Adresse wird über Kataster ermittelt …',
      addrLoading:'Adresse wird ermittelt …',
      addrNone:'Keine Hausnummer zugeordnet',
      addrExactSub:'Aktuelle Adresse (Stadt Wien OGD)',
      addrNearPrefix:'Nähe ',
      addrNearSub:d=>`Nächste Adresse ca. ${d} m (Stadt Wien OGD)`,
      addrFar:'Unbebautes Grundstück / Freifläche',
      addrFarSub:d=>`Nächste Adresse > ${d} m entfernt`,
      addrOffline:'Adresse offline nicht abrufbar',
      statusLoading:'Grundstücksgrenzen werden geladen …',
      statusSearching:'Grundstück wird im Kataster gesucht …',
      statusNotFound:'Keine aktuelle Fläche zu dieser Nummer gefunden.',
      statusAddrNoData:'Keine Preisdaten direkt für diese Adresse im gewählten Filter.',
      statusCadastreFail:partial=>'BEV-Katasterkacheln (Grundstücksgrenzen) konnten gerade '+(partial?'teilweise ':'')+'nicht von kataster.bev.gv.at geladen werden (z. B. kurze Server-Überlastung oder fehlende Verbindung). Preisliste und Übersicht bleiben nutzbar.',
      retry:'Erneut versuchen',
      legendDetailBars:m=>`Preistürme je Grundstück (${m})`,
      legendDetailFlat:m=>`Grundstücke (${m})`,
      legendOverviewBars:m=>`Preistürme je Gebiet (${m})`,
      legendOverviewFlat:m=>`Kreise je Gebiet (${m} · Anzahl)`,
      layersBtn:'Ebenen',
      layersTitle:'Kartenebenen',
      layersReset:'Alle aus',
      secTransit:'Öffis',
      secContext:'Stadt & Umfeld',
      secPois:'Wichtige Orte',
      layersLoading:'Stadt-Ebenen werden geladen …',
      layersLoadErr:'Ebenen konnten nicht geladen werden.',
      lyrUbahn:'U-Bahn (U1–U6)',
      lyrUbahnSync:'Mit Zeitreise wachsen (ab 1973)',
      lyrUbahnPlan:'U2 / U5 Ausbau (Planung)',
      lyrSbahn:'S-Bahn & Regionalbahn',
      lyrTram:'Straßenbahn & Badner Bahn',
      lyrBus:'Stadtbus',
      lyrDistricts:'Bezirksgrenzen (1.–23.)',
      lyrProtected:'Schutzzonen',
      lyrMunicipal:'Gemeindebauten',
      lyrBike:'Radwegenetz',
      lyrMarket:'Märkte',
      lyrHospital:'Spitäler',
      lyrUni:'Unis',
      lyrSchool:'Schulen',
      tipOpened:'eröffnet',
      tipPlanned:'Planung',
      tipSbahn:'S-Bahn / Bahn',
      tipTram:'Straßenbahn',
      tipBus:'Stadtbus',
      tipMunicipal:'Gemeindebau',
      tipBuilt:'Bj.',
      tipUnits:'Whg.',
      tipProtected:'Schutzzone',
      tipMarket:'Markt',
      tipHospital:'Spital',
      tipUni:'Universität / FH',
      tipSchool:'Schule',
      growthShort:'Anstieg',
      growthInsufficient:'Zu wenig Vergleichsdaten',
      credits:y=>`<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap-Mitwirkende</a> · <a href="https://kataster.bev.gv.at/" target="_blank" rel="noopener">© BEV ${y}</a> · <a href="https://data.wien.gv.at/" target="_blank" rel="noopener">Stadt Wien</a>`,
      infoTitle:'Daten und Quellen',
      actorDialogTitle:'Beteiligte (Käufer & Verkäufer)',
      actorDialogHtml:()=>`<p>In der Wiener Kaufpreissammlung wird bei jeder Transaktion eine <b>grobe Rechtsform-Kategorie</b> für Käufer:innen (Erwerber) und Verkäufer:innen (Veräußerer) erfasst – komplett ohne Namen oder persönliche Angaben.</p>
<h3>1. Rolle wählen (Käufer · Verkäufer · Beide)</h3>
<ul>
<li><b>Käufer (Erwerber):</b> Zeigt nur Transaktionen, bei denen die gewählte Gruppe die Liegenschaft <b>gekauft</b> hat.</li>
<li><b>Verkäufer (Veräußerer):</b> Zeigt nur Transaktionen, bei denen die gewählte Gruppe die Liegenschaft <b>verkauft</b> hat.</li>
<li><b>Beide:</b> Zeigt alle Transaktionen, bei denen die gewählte Gruppe auf <b>mindestens einer Seite</b> beteiligt war.</li>
</ul>
<h3>2. Gruppen (Rechtsform-Codes der Stadt Wien)</h3>
<ul>
<li><b>Privatpersonen (Code 9):</b> Natürliche Personen (private Käufer:innen oder Verkäufer:innen).</li>
<li><b>Juristische Personen des Privatrechts (Code 8):</b> Unternehmen und private Gesellschaften (z. B. GmbH, AG, KG, OG, Privatstiftungen, Immobilieninvestoren).</li>
<li><b>Gemeinnützige Bauvereinigungen (Code 3):</b> Wohnbaugenossenschaften und gemeinnützige Bauträger (z. B. für geförderten Wohnbau).</li>
<li><b>Öffentliche Hand (Codes 1, 2, 4–7, 10–14):</b> Gebietskörperschaften und öffentliche Einrichtungen (z. B. Stadt Wien, Bund, Länder, Wiener Stadtwerke, ÖBB).</li>
</ul>
<h3>Beispiele für Auswertungen</h3>
<p>Mit <b>Käufer + Privatrechtl.</b> siehst du alle Käufe durch Firmen und Investoren. Mit <b>Verkäufer + Privat</b> siehst du, wo Privatpersonen verkauft haben. Mit <b>Käufer + Gemeinnützig</b> erkennst du Standorte des gemeinnützigen Wohnbaus.</p>`,
      infoHtml:(total,minY,maxY)=>`<p>Die Übersicht zeigt Grundstücke sowie Median, Durchschnitt (Ø), Höchstpreis oder den prozentualen <b>Preisanstieg</b> je Katastralgemeinde (als 2.5D-Preistürme oder Kreise). Im Modus <b>Anstieg %</b> werden frühe und späte Jahre des gewählten Zeitraums (bzw. bei Mehrfachverkäufen der erste und letzte Verkauf desselben Grundstücks) verglichen.</p>
<h3>Was bedeutet ein Kaufpreis?</h3>
<p>Die Wiener Kaufpreissammlung enthält ${total} Beobachtungen aus den Jahren ${minY} bis ${maxY}. Angezeigt wird der erfasste Betrag in Euro ohne Inflationsbereinigung. Ein Vorgang kann mehrere Grundstücke oder Anteile betreffen.</p>
<h3>Beteiligte (Käufer- &amp; Verkäufergruppen)</h3>
<ul>
<li><b>Privatpersonen (Code 9):</b> Natürliche Personen.</li>
<li><b>Juristische Personen des Privatrechts (Code 8):</b> Unternehmen wie GmbH, AG, KG, OG, Privatstiftungen, Immobilieninvestoren.</li>
<li><b>Gemeinnützige Bauvereinigungen (Code 3):</b> Wohnbaugenossenschaften und gemeinnützige Bauträger.</li>
<li><b>Öffentliche Hand (Codes 1, 2, 4–7, 10–14):</b> Stadt Wien, Bund, Länder, Wiener Stadtwerke, ÖBB u. Ä.</li>
</ul>
<p>Es sind keine Namen oder Hinweise auf die Staatsbürgerschaft (z. B. Devisenausländer) enthalten.</p>
<h3>Quellen und Lizenzen</h3>
<p>Datenquelle: Stadt Wien – <a href="https://data.wien.gv.at/" target="_blank" rel="noopener">data.wien.gv.at</a>. <a href="https://github.com/anatexis/real_estate_transactions_vienna" target="_blank" rel="noopener">Aufbereiteter Auszug</a>, <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noopener">CC BY 4.0</a>.</p>
<p>Aktuelle Adressen werden live über den öffentlichen OGD-Adressservice der Stadt Wien (CC BY 4.0) ermittelt. Kartenebenen (U-Bahn mit Eröffnungsjahren, S-Bahn, Straßenbahn, Bus, Bezirksgrenzen, Schutzzonen, Gemeindebauten, Radwegenetz, Schulen, Unis, Spitäler, Märkte): Stadt Wien – data.wien.gv.at (CC BY 4.0). Stadtplan © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap-Mitwirkende</a> (ODbL 1.0). Grundstücke © <a href="https://kataster.bev.gv.at/" target="_blank" rel="noopener">BEV</a> (CC BY 4.0).</p>`
    },
    en:{
      htmlLang:'en',
      docTitle:(a,b)=>`Vienna Land Price Map · Parcels ${a}–${b}`,
      brand:'Vienna <b>Land Prices</b>',
      brandTitle:'Reset view',
      about:'Data & Sources',
      close:'Close',
      mapAria:'Vienna map. Pan with arrow keys and zoom with plus or minus. Parcels can also be selected from the list.',
      mapPaneAria:'City map',
      panelAria:'Price search',
      home:'Show all of Vienna',
      zoomIn:'Zoom in',
      zoomOut:'Zoom out',
      searchPlaceholder:'Address, street, district (KG) or parcel number',
      clearSearch:'Clear search',
      chartPricesTitle:m=>`Price trend (${m})`,
      chartCountTitle:'Sales per year',
      chartModePrice:'Prices',
      chartModeCount:'Count',
      peak:'Peak',
      vsVienna:'vs. Vienna',
      vienna:'Vienna',
      reset:'All years',
      play:'Time travel',
      pause:'Pause',
      playAriaStart:'Start time travel',
      playAriaStop:'Pause time travel',
      modeSingle:'Single year',
      modeWin5:'5 years',
      modeCum:'Up to year',
      playModeTitle:'Time-travel mode',
      speedTitle:'Playback speed',
      fromAria:'From year',
      toAria:'To year',
      modeBars:'Price towers',
      modeFlat:'Parcels',
      metric:{median:'Median',mean:'Avg',max:'Max',sqm:'€/m²',growth:'Growth %'},
      metricFull:{median:'Median',mean:'Average',max:'Maximum',sqm:'Median €/m²',growth:'Price growth %'},
      rampPrice:['≤ €50k','€300k','€1.5M','€10M+'],
      rampSqm:['≤ €100/m²','€500/m²','€2,000/m²','€10k+/m²'],
      rampGrowth:['0%','+150%','+500%','+1,500%+'],
      actorsLabel:'Parties',
      roleBuyer:'Buyer',
      roleSeller:'Seller',
      roleEither:'Either',
      actorHelp:'Explain roles & groups',
      actorAll:'All',
      activeFilterPrefix:'Active filter',
      roles:{
        buyer:{title:'Buyer',desc:'Shows only transactions where the selected group bought the property.'},
        seller:{title:'Seller',desc:'Shows only transactions where the selected group sold the property.'},
        either:{title:'Either (Buyer or Seller)',desc:'Shows all transactions where the selected group was either the buyer or the seller.'}
      },
      actorHelpOverview:'Pick a role first (Buyer, Seller, or Either) and then a party group. Example: “Buyer” + “Corporate” shows all acquisitions by companies/investors; “Seller” + “Private” shows all sales by private individuals.',
      actors:{
        1:{short:'Private',title:'Private individuals (Code 9)',desc:'Natural persons buying or selling land privately.'},
        2:{short:'Corporate',title:'Private-law legal entities (Code 8)',desc:'Companies and private corporations (e.g. GmbH, AG, partnerships, private foundations, real estate investors).'},
        3:{short:'Non-profit',title:'Non-profit housing associations (Code 3)',desc:'Housing cooperatives and limited-profit developers (subsidized/social housing).'},
        4:{short:'Public',title:'Public sector (Codes 1, 2, 4–7, 10–14)',desc:'Municipal, state, and federal bodies and public utilities (e.g. City of Vienna, federal government, Wiener Stadtwerke, ÖBB).'},
        0:{short:'Other',title:'Other / Official notice (Code 13 etc.)',desc:'Administrative notice recipients (building-plot compensation) or unspecified.'}
      },
      tabAreas:'Districts',
      tabRepeat:'Repeat sales',
      tabTop:'Top deals',
      repeatSortCount:'Most sold',
      repeatSortGrowth:'Biggest jump',
      repeatMapOnly:'Repeat sales only on map',
      repeatTitle:'Repeat-sale parcels',
      repeatSub:(n,m)=>`${n} parcels with ≥ 2 records (${m} across different years)`,
      topTitle:'Highest purchase prices',
      topSub:n=>`Top ${n} individual transactions in current filter`,
      records:'records',
      salesShort:'sales',
      parcels:'parcels',
      areas:'districts',
      areasTitle:'Cadastral districts',
      searchTitle:'Search results',
      matchesPeriod:n=>`${n} matches in current filter`,
      noMatches:'No matches. Adjust time period or filters, or search an address (e.g. “Mühlweg 13”) or parcel number (“1002 .14/4”).',
      street:'Street',
      address:'Address',
      parcel:'Parcel',
      parcelNo:'No.',
      kg:'KG',
      back:'Back',
      showList:'Show list',
      showMap:'Show map',
      latestPrice:'Latest recorded price · ',
      entriesInYear:'Records in ',
      pricesInPeriod:'Prices in current filter',
      shareLink:'Share',
      shareCopied:'Copied!',
      cadastreArea:a=>`Current cadastre area (BEV): approx. ${a}`,
      areaMismatch:(hist,cad,nr,per)=>`<b>Area note:</b> The historical sale covered <b>${hist}</b>${per?' ('+per+')':''}, whereas parcel No. ${nr} currently measures only approx. <b>${cad}</b> in the cadastre. The plot was likely subdivided after the sale, or the transaction covered multiple parcels.`,
      areaMismatchLarger:(hist,cad,nr,per)=>`<b>Area note:</b> The historical sale covered <b>${hist}</b>${per?' ('+per+')':''}, whereas parcel No. ${nr} currently measures approx. <b>${cad}</b> in the cadastre (boundaries were likely merged or reshaped since then).`,
      detailNotice:'A single price may cover multiple parcels or partial shares. Current parcel boundaries and street addresses may differ from historical ones.',
      clickForDetails:'Click for details & address',
      addrPending:'Resolving address via cadastre…',
      addrLoading:'Resolving address…',
      addrNone:'No street number assigned',
      addrExactSub:'Current address (City of Vienna OGD)',
      addrNearPrefix:'Near ',
      addrNearSub:d=>`Nearest address approx. ${d} m (City of Vienna OGD)`,
      addrFar:'Unbuilt parcel / open land',
      addrFarSub:d=>`Nearest address > ${d} m away`,
      addrOffline:'Address unavailable offline',
      statusLoading:'Loading parcel boundaries…',
      statusSearching:'Locating parcel in cadastre…',
      statusNotFound:'No current parcel polygon found for this number.',
      statusAddrNoData:'No price records directly at this address in the current filter.',
      statusCadastreFail:partial=>'BEV cadastre tiles (parcel boundaries) could not be '+(partial?'fully ':'')+'loaded from kataster.bev.gv.at right now (e.g. temporary server load or offline connection). The price list and overview remain usable.',
      retry:'Retry',
      legendDetailBars:m=>`Price towers per parcel (${m})`,
      legendDetailFlat:m=>`Parcels (${m})`,
      legendOverviewBars:m=>`Price towers by area (${m})`,
      legendOverviewFlat:m=>`Circles by area (${m} · count)`,
      layersBtn:'Layers',
      layersTitle:'Map layers',
      layersReset:'Turn all off',
      secTransit:'Public transit',
      secContext:'City context',
      secPois:'Points of interest',
      layersLoading:'Loading city layers…',
      layersLoadErr:'Could not load city layers.',
      lyrUbahn:'U-Bahn (U1–U6)',
      lyrUbahnSync:'Grow with time travel (from 1973)',
      lyrUbahnPlan:'U2 / U5 extension (planned)',
      lyrSbahn:'S-Bahn & commuter rail',
      lyrTram:'Tram & Badner Bahn',
      lyrBus:'City bus',
      lyrDistricts:'District borders (1st–23rd)',
      lyrProtected:'Heritage protection zones',
      lyrMunicipal:'Municipal housing (Gemeindebau)',
      lyrBike:'Cycling network',
      lyrMarket:'Markets',
      lyrHospital:'Hospitals',
      lyrUni:'Universities',
      lyrSchool:'Schools',
      tipOpened:'opened',
      tipPlanned:'planned',
      tipSbahn:'S-Bahn / Rail',
      tipTram:'Tram',
      tipBus:'City bus',
      tipMunicipal:'Municipal housing',
      tipBuilt:'Built',
      tipUnits:'units',
      tipProtected:'Heritage zone',
      tipMarket:'Market',
      tipHospital:'Hospital',
      tipUni:'University',
      tipSchool:'School',
      growthShort:'Growth',
      growthInsufficient:'Not enough comparison data',
      credits:y=>`<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> · <a href="https://kataster.bev.gv.at/" target="_blank" rel="noopener">© BEV ${y}</a> · <a href="https://data.wien.gv.at/" target="_blank" rel="noopener">City of Vienna</a>`,
      infoTitle:'Data & Sources',
      actorDialogTitle:'Parties (Buyers & Sellers)',
      actorDialogHtml:()=>`<p>For each transaction, Vienna’s purchase-price registry records a <b>coarse legal-entity category</b> for the buyer and the seller — without any personal or company names.</p>
<h3>1. Choose a role (Buyer · Seller · Either)</h3>
<ul>
<li><b>Buyer:</b> Shows only transactions where the selected group <b>bought</b> the property.</li>
<li><b>Seller:</b> Shows only transactions where the selected group <b>sold</b> the property.</li>
<li><b>Either:</b> Shows all transactions where the selected group appeared on <b>at least one side</b>.</li>
</ul>
<h3>2. Party categories (City of Vienna codes)</h3>
<ul>
<li><b>Private individuals (Code 9):</b> Natural persons buying or selling privately.</li>
<li><b>Private-law legal entities (Code 8):</b> Corporations and private companies (e.g. GmbH, AG, partnerships, private foundations, real estate investors).</li>
<li><b>Non-profit housing associations (Code 3):</b> Housing cooperatives and limited-profit social housing developers.</li>
<li><b>Public sector (Codes 1, 2, 4–7, 10–14):</b> Municipal, state, and federal bodies and utilities (e.g. City of Vienna, federal government, Wiener Stadtwerke, ÖBB).</li>
</ul>
<h3>Example filters</h3>
<p>Select <b>Buyer + Corporate</b> to explore acquisitions by private companies and investors, <b>Seller + Private</b> to see where private individuals sold, or <b>Buyer + Non-profit</b> to spot social-housing land purchases.</p>`,
      infoHtml:(total,minY,maxY)=>`<p>The overview displays parcels along with the median, average (Avg), maximum price, or percentage <b>price growth</b> per cadastral district (as 2.5D towers or circles). In <b>Growth %</b> mode, early vs. late years of the selected period are compared (and for zoomed-in repeat-sale parcels, the first vs. latest recorded sale of the exact same parcel).</p>
<h3>What does a purchase price mean?</h3>
<p>This Vienna land purchase dataset contains ${total} observations from ${minY} to ${maxY}. Shown amounts are recorded prices in euros without inflation adjustment. A single transaction may cover multiple parcels or partial ownership shares.</p>
<h3>Buyer &amp; Seller Categories</h3>
<ul>
<li><b>Private individuals (Code 9):</b> Natural persons.</li>
<li><b>Private-law legal entities (Code 8):</b> Corporations and private companies (GmbH, AG, partnerships, foundations, real estate investors).</li>
<li><b>Non-profit housing associations (Code 3):</b> Housing cooperatives and limited-profit social housing developers.</li>
<li><b>Public sector (Codes 1, 2, 4–7, 10–14):</b> City of Vienna, federal/state government, Wiener Stadtwerke, ÖBB, etc.</li>
</ul>
<p>The dataset contains no personal names and no citizenship/foreign-buyer information.</p>
<h3>Sources &amp; Licenses</h3>
<p>Data source: City of Vienna – <a href="https://data.wien.gv.at/" target="_blank" rel="noopener">data.wien.gv.at</a>. <a href="https://github.com/anatexis/real_estate_transactions_vienna" target="_blank" rel="noopener">Processed extract</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.</p>
<p>Current street addresses are resolved live via the public City of Vienna OGD Address Service (CC BY 4.0). Map overlays (U-Bahn with opening years, S-Bahn, tram, bus, district borders, heritage protection zones, municipal housing, cycling network, schools, universities, hospitals, markets): City of Vienna – data.wien.gv.at (CC BY 4.0). Basemap © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> (ODbL 1.0). Parcels © <a href="https://kataster.bev.gv.at/" target="_blank" rel="noopener">BEV</a> (CC BY 4.0).</p>`
    }
  };

  let savedLang='de';
  try{const s=localStorage.getItem('vienna_prices_lang');if(s==='en'||s==='de')savedLang=s;}catch(_){}

  const [minYear,maxYear]=Atlas.yearRange(sales);
  const state={
    lang:savedLang,
    kg:0,key:null,
    minYear,maxYear,from:minYear,to:maxYear,
    actorGroup:0,         // 0=all, 1=private, 2=corporate, 3=nonprofit, 4=public
    actorRole:'buyer',    // 'buyer' | 'seller' | 'either'
    repeatOnly:false,
    activeTab:'areas',    // 'areas' | 'repeat' | 'top'
    repeatSort:'count',   // 'count' | 'growth'
    filteredRows:sales,
    all:Atlas.index(sales,minYear,maxYear),
    index:new Map(),
    byArea:new Map(),
    areaStats:new Map(),
    growthData:{windows:null,byKg:new Map(),overall:null},
    viewMode:'bars',
    priceMetric:'median', // 'median' | 'mean' | 'max' | 'growth'
    playing:false,
    addressByKey:new Map(),
    layers:{
      ubahn:true,
      ubahnTimeSync:true,
      ubahnPlan:false,
      sbahn:false,
      tram:false,
      bus:false,
      districts:false,
      protected:false,
      municipal:false,
      bike:false,
      poiMarket:false,
      poiHospital:false,
      poiUni:false,
      poiSchool:false
    }
  };

  const t=()=>I18N[state.lang];
  const locale=()=>state.lang==='en'?'en-US':'de-DE';
  const count=n=>new Intl.NumberFormat(locale()).format(n);
  const price=n=>new Intl.NumberFormat(locale(),{style:'currency',currency:'EUR',minimumFractionDigits:0,maximumFractionDigits:2}).format(n);
  const shortPrice=n=>{
    if(!(n>0))return state.lang==='en'?'€0':'0 €';
    if(state.lang==='en'){
      if(n>=1e6)return '€'+(n/1e6).toLocaleString('en-US',{maximumFractionDigits:n>=10e6?0:1})+'M';
      if(n>=1e3)return '€'+Math.round(n/1e3)+'k';
      return '€'+Math.round(n);
    }
    if(n>=1e6)return (n/1e6).toLocaleString('de-DE',{maximumFractionDigits:n>=10e6?0:1})+' Mio.';
    if(n>=1e3)return Math.round(n/1e3)+'k €';
    return Math.round(n)+' €';
  };
  const circlePrice=n=>{
    if(!(n>0))return '–';
    if(state.lang==='en'){
      if(n>=1e6)return '€'+(n/1e6).toLocaleString('en-US',{maximumFractionDigits:n>=10e6?0:1})+'M';
      if(n>=1e3)return '€'+Math.round(n/1e3)+'k';
      return '€'+Math.round(n);
    }
    if(n>=1e6)return (n/1e6).toLocaleString('de-DE',{maximumFractionDigits:n>=10e6?0:1})+'M';
    if(n>=1e3)return Math.round(n/1e3)+'k';
    return Math.round(n)+'€';
  };
  const formatPct=pct=>{
    if(pct===null||pct===undefined||Number.isNaN(pct))return '–';
    const r=Math.round(pct);
    return (r>=0?'+':'')+count(r)+(state.lang==='en'?'%':' %');
  };
  const formatSqm=m=>m>0?count(Math.round(m))+' m²':'';
  const formatPerSqm=v=>{
    if(!(v>0))return '';
    const r=Math.round(v);
    return state.lang==='en'?('€'+count(r)+'/m²'):(count(r)+' €/m²');
  };
  const shortSqm=v=>{
    if(!(v>0))return state.lang==='en'?'€0/m²':'0 €/m²';
    if(v>=1e4){
      const k=(v/1e3).toLocaleString(locale(),{maximumFractionDigits:1})+'k';
      return state.lang==='en'?('€'+k+'/m²'):(k+' €/m²');
    }
    return formatPerSqm(v);
  };
  const circleSqm=v=>{
    if(!(v>0))return '–';
    if(v>=1e4)return (state.lang==='en'?'€':'')+(v/1e3).toLocaleString(locale(),{maximumFractionDigits:1})+'k';
    return (state.lang==='en'?'€':'')+count(Math.round(v))+(state.lang==='en'?'':'€');
  };
  const metricLabel=()=>t().metric[state.priceMetric];

  const query=get('query'),heading=get('heading'),results=get('results');
  const names=Object.keys(areas).map(Number).sort((a,b)=>areas[a][0].localeCompare(areas[b][0],'de'));
  const icon=id=>'<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>';
  const safe=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const norm=s=>s.toLowerCase().replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  const roads=Object.keys(streets).map(n=>[n,norm(n)]);

  const fromSel=get('from'),toSel=get('to'),rangeFrom=get('rangeFrom'),rangeTo=get('rangeTo'),histEl=get('hist'),overlayEl=get('chartOverlay');
  for(let y=minYear;y<=maxYear;y++){
    fromSel.add(new Option(y,y));toSel.add(new Option(y,y));
  }
  rangeFrom.min=rangeTo.min=String(minYear);
  rangeFrom.max=rangeTo.max=String(maxYear);
  fromSel.value=rangeFrom.value=String(minYear);
  toSel.value=rangeTo.value=String(maxYear);

  let map,previousQuery='',list=[],shown=0,street='',savedScroll=0;
  let chartMode='price'; // 'price' | 'count'
  let statsVienna=[],statsSelectedKg=null,hoverYear=null;
  let playTimer=0,speeds=[1,2,4],speedIdx=0;
  let liveAddresses=[],addrSearchTimer=0,addrSearchSeq=0;
  let hoveredActor=null,hoveredRole=null;

  function formatAddress(addr){
    const L=t();
    if(!addr)return {label:L.addrPending,sub:'City of Vienna OGD'};
    if(addr.kind==='loading')return {label:L.addrLoading,sub:''};
    if(addr.kind==='exact')return {label:addr.base+', '+addr.plz,sub:L.addrExactSub};
    if(addr.kind==='near')return {label:L.addrNearPrefix+addr.base+', '+addr.plz,sub:L.addrNearSub(Math.round(addr.dist))};
    if(addr.kind==='far')return {label:L.addrFar,sub:L.addrFarSub(Math.round(addr.dist))};
    if(addr.kind==='osm')return {label:L.addrNearPrefix+addr.base,sub:'OpenStreetMap (offline)'};
    if(addr.kind==='offline')return {label:L.addrOffline,sub:''};
    return {label:L.addrNone,sub:''};
  }

  function renderActorHint(){
    const box=get('actorHint'), L=t();
    if(hoveredRole){
      box.hidden=false;
      box.innerHTML='<p><b>'+safe(L.roles[hoveredRole].title)+':</b> '+safe(L.roles[hoveredRole].desc)+'</p>';
      return;
    }
    const g=hoveredActor!==null?hoveredActor:state.actorGroup;
    if(g && L.actors[g]){
      box.hidden=false;
      const roleObj=L.roles[state.actorRole];
      const prefix=(hoveredActor===null && state.actorGroup)?'<b>'+safe(L.activeFilterPrefix+': '+roleObj.title+' = '+L.actors[g].short)+'</b><br>':'';
      box.innerHTML='<p>'+prefix+'<b>'+safe(L.actors[g].title)+':</b> '+safe(L.actors[g].desc)+'</p>';
    }else{
      box.hidden=true;
    }
  }

  function applyLanguage(){
    const L=t();
    document.documentElement.lang=L.htmlLang;
    document.title=L.docTitle(minYear,maxYear);
    get('brandText').innerHTML=L.brand;
    get('brand').title=L.brandTitle;
    get('about').title=L.about;get('about').setAttribute('aria-label',L.about);
    get('closeInfo').setAttribute('aria-label',L.close);
    get('closeActorDialog').setAttribute('aria-label',L.close);
    get('mapPane').setAttribute('aria-label',L.mapPaneAria);
    get('map').setAttribute('aria-label',L.mapAria);
    get('panel').setAttribute('aria-label',L.panelAria);
    get('home').title=L.home;get('home').setAttribute('aria-label',L.home);
    get('plus').setAttribute('aria-label',L.zoomIn);
    get('minus').setAttribute('aria-label',L.zoomOut);
    query.placeholder=L.searchPlaceholder;
    query.setAttribute('aria-label',L.searchPlaceholder);
    get('clear').setAttribute('aria-label',L.clearSearch);
    get('metricPrice').textContent=L.chartModePrice;
    get('metricCount').textContent=L.chartModeCount;
    get('reset').textContent=L.reset;
    get('lblModeBars').textContent=L.modeBars;
    get('lblModeFlat').textContent=L.modeFlat;
    get('lblLayersBtn').textContent=L.layersBtn;
    get('lblLayersTitle').textContent=L.layersTitle;
    get('layersReset').textContent=L.layersReset;
    get('lblSecTransit').textContent=L.secTransit;
    get('lblSecContext').textContent=L.secContext;
    get('lblSecPois').textContent=L.secPois;
    for(const el of get('layerMenu').querySelectorAll('[data-i18n]')){
      const k=el.dataset.i18n;
      if(L[k])el.textContent=L[k];
    }
    syncLayersUI();
    get('pmMedian').textContent=L.metric.median;
    get('pmMean').textContent=L.metric.mean;
    get('pmMax').textContent=L.metric.max;
    get('pmSqm').textContent=L.metric.sqm;
    get('pmGrowth').textContent=L.metric.growth;
    get('playMode').title=L.playModeTitle;get('playMode').setAttribute('aria-label',L.playModeTitle);
    const opts=get('playMode').options;
    opts[0].textContent=L.modeSingle;
    opts[1].textContent=L.modeWin5;
    opts[2].textContent=L.modeCum;
    get('playSpeed').title=L.speedTitle;get('playSpeed').setAttribute('aria-label',L.speedTitle);
    fromSel.setAttribute('aria-label',L.fromAria);
    toSel.setAttribute('aria-label',L.toAria);
    get('lblActors').textContent=L.actorsLabel;
    get('roleBuyer').textContent=L.roleBuyer;
    get('roleSeller').textContent=L.roleSeller;
    get('roleEither').textContent=L.roleEither;
    get('actorHelpBtn').title=L.actorHelp;get('actorHelpBtn').setAttribute('aria-label',L.actorHelp);
    get('chipAll').textContent=L.actorAll;
    for(const g of [1,2,3,4])get('chip'+g).textContent=L.actors[g].short;
    get('tabAreas').textContent=L.tabAreas;
    get('tabRepeat').textContent=L.tabRepeat;
    get('tabTop').textContent=L.tabTop;
    get('statusRetry').textContent=L.retry;
    get('credits').innerHTML=L.credits(new Date().getFullYear());
    get('infoTitle').textContent=L.infoTitle;
    get('infoBody').innerHTML=L.infoHtml(count(sales.length),minYear,maxYear);
    get('actorDialogTitle').textContent=L.actorDialogTitle;
    get('actorDialogBody').innerHTML=L.actorDialogHtml();
    get('play').innerHTML=icon(state.playing?'pause':'play')+'<span>'+(state.playing?L.pause:L.play)+'</span>';
    get('play').setAttribute('aria-label',state.playing?L.playAriaStop:L.playAriaStart);
    get('langDe').classList.toggle('active',state.lang==='de');
    get('langDe').setAttribute('aria-pressed',String(state.lang==='de'));
    get('langEn').classList.toggle('active',state.lang==='en');
    get('langEn').setAttribute('aria-pressed',String(state.lang==='en'));
    renderActorHint();
    updateRampLabels();
    sheet(get('panel').classList.contains('open'));
    renderChart();
    updateBadge();
    render();
    if(map)map.refresh();
  }

  function updateRampLabels(){
    const L=t();
    const ramp=state.priceMetric==='growth'?L.rampGrowth:state.priceMetric==='sqm'?L.rampSqm:L.rampPrice;
    get('rampLabels').innerHTML=ramp.map(s=>'<span>'+safe(s)+'</span>').join('');
  }

  function sheet(open){
    const L=t();
    get('panel').classList.toggle('open',open);
    get('mobile').innerHTML=icon(open?'map':'list')+(open?L.showMap:L.showList);
  }
  get('mobile').onclick=()=>sheet(!get('panel').classList.contains('open'));

  function syncSliderFill(){
    const span=Math.max(1,maxYear-minYear);
    const left=((state.from-minYear)/span)*100;
    const right=((maxYear-state.to)/span)*100;
    const fill=get('sliderFill');
    fill.style.left=left+'%';
    fill.style.right=right+'%';
    rangeFrom.style.zIndex=state.from>maxYear-4?'4':'2';
    rangeTo.style.zIndex='3';
  }

  function chartPriceKey(){
    return state.priceMetric==='mean'?'mean':state.priceMetric==='max'?'max':state.priceMetric==='sqm'?'sqm':'median';
  }

  function renderChart(){
    const L=t(), pk=chartPriceKey();
    const primary=statsSelectedKg||statsVienna;
    const isPrice=chartMode==='price';
    get('lblChartTitle').textContent=isPrice?L.chartPricesTitle(L.metric[pk]):L.chartCountTitle;
    const vals=primary.map(s=>isPrice?s[pk]:s.count);
    const viennaVals=statsSelectedKg?statsVienna.map(s=>isPrice?s[pk]:s.count):null;
    // Ignore sparse outlier years (e.g. 2 rows in 1979) when scaling price charts so 1987-2024 stays legible
    const minN=isPrice?(state.kg?2:5):1;
    const robustVals=primary.map((s,i)=>(s.count>=minN?vals[i]:0));
    const robustVienna=isPrice && viennaVals?statsVienna.map((s,i)=>(s.count>=5?viennaVals[i]:0)):[];
    const max=Math.max(1,...robustVals,...robustVienna) || Math.max(1,...vals);
    histEl.innerHTML=primary.map((s,i)=>{
      const active=s.year>=state.from && s.year<=state.to;
      const sparse=isPrice && s.count>0 && s.count<minN;
      const pct=Math.max(2,Math.min(100,100*vals[i]/max));
      const cls=(isPrice?'price-bar ':'')+(active?'':'dim ')+(sparse?'sparse':'');
      return '<i class="'+cls.trim()+'" data-y="'+s.year+'" style="height:'+pct+'%"></i>';
    }).join('');

    // Draw dashed Vienna reference line when inspecting a single KG
    if(viennaVals && isPrice){
      const n=viennaVals.length;
      const pts=[];
      for(let i=0;i<n;i++){
        if(viennaVals[i]>0 && statsVienna[i].count>=5){
          const x=((i+0.5)/n)*100;
          const y=100-Math.min(100,(viennaVals[i]/max)*94)-2;
          pts.push(x.toFixed(2)+','+y.toFixed(2));
        }
      }
      overlayEl.setAttribute('viewBox','0 0 100 100');
      overlayEl.innerHTML=pts.length>1
        ?'<polyline fill="none" stroke="#132f36" stroke-opacity="0.65" stroke-width="1.6" stroke-dasharray="2.5 2" vector-effect="non-scaling-stroke" points="'+pts.join(' ')+'"/>'
        :'';
    }else{
      overlayEl.innerHTML='';
    }

    // Chart metadata line (instant hover readout OR overall growth summary + peak)
    const fmtMetric=v=>pk==='sqm'?shortSqm(v):shortPrice(v);
    const trendEl=get('chartTrend'), peakEl=get('chartPeak');
    if(hoverYear!==null){
      const s=primary[hoverYear-minYear];
      if(s){
        trendEl.textContent=s.year+': '+(isPrice?(L.metric[pk]+' '+fmtMetric(s[pk])+' · '+count(s.count)+' '+L.salesShort):(count(s.count)+' '+L.salesShort+(s[pk]?' · '+L.metric[pk]+' '+fmtMetric(s[pk]):'')));
      }
    }else if(isPrice){
      // Compute clean price rise across active period (starting >=1987 if full range)
      const activePts=primary.filter(s=>s.year>=Math.max(state.from,state.from<1987&&state.to>=1995?1987:state.from) && s.year<=state.to && s[pk]>0 && s.count>=3);
      if(activePts.length>=2){
        const first=activePts[0], last=activePts[activePts.length-1];
        const pct=((last[pk]-first[pk])/first[pk])*100;
        const prefix=state.kg?(areas[state.kg][0]+' ('+L.vsVienna+'): '):'';
        trendEl.textContent=prefix+first.year+' → '+last.year+': '+formatPct(pct);
      }else if(state.kg){
        trendEl.textContent=areas[state.kg][0]+' · --- '+L.vienna;
      }else{
        trendEl.textContent='';
      }
    }else{
      const totalSel=primary.reduce((acc,s)=>acc+(s.year>=state.from&&s.year<=state.to?s.count:0),0);
      trendEl.textContent=(state.kg?areas[state.kg][0]+': ':'')+count(totalSel)+' '+L.records;
    }

    let peakIdx=-1, peakVal=0;
    for(let i=0;i<vals.length;i++){
      if(primary[i].count>=minN && vals[i]>peakVal){peakVal=vals[i];peakIdx=i;}
    }
    if(peakIdx<0){
      for(let i=0;i<vals.length;i++)if(vals[i]>peakVal){peakVal=vals[i];peakIdx=i;}
    }
    const peakYear=peakIdx>=0?primary[peakIdx].year:'';
    peakEl.textContent=peakVal>0?(L.peak+': '+(isPrice?fmtMetric(peakVal):count(peakVal))+' ('+peakYear+')'):'';
  }

  function updateBadge(){
    const L=t();
    get('timeBadge').classList.toggle('playing',state.playing);
    if(state.priceMetric==='growth'){
      const g=state.growthData;
      if(g.windows){
        get('timeYears').textContent=g.windows.earlyFrom+'–'+g.windows.earlyTo+' → '+g.windows.lateFrom+'–'+g.windows.lateTo;
        get('timeMeta').textContent=g.overall?(L.vienna+' '+formatPct(g.overall.growthPct)+' ('+shortPrice(g.overall.earlyMedian)+' → '+shortPrice(g.overall.lateMedian)+')'):L.growthInsufficient;
      }else{
        get('timeYears').textContent=state.from===state.to?String(state.from):state.from+'–'+state.to;
        get('timeMeta').textContent=L.growthInsufficient;
      }
      return;
    }
    const label=state.from===state.to?String(state.from):state.from+'–'+state.to;
    get('timeYears').textContent=label;
    let tx=0;
    const vals=[];
    for(const entry of state.index.values()){
      for(const s of entry.sales){
        tx++;
        if(state.priceMetric==='sqm'){if(s[1]>0 && s[4]>0)vals.push(s[1]/s[4]);}
        else if(s[1]>0)vals.push(s[1]);
      }
    }
    const val=state.priceMetric==='sqm'?Atlas.median(vals):Atlas.statValue(vals,state.priceMetric);
    const valFmt=val?(state.priceMetric==='sqm'?shortSqm(val):shortPrice(val)):'';
    const actorTag=state.actorGroup?' · '+L.actors[state.actorGroup].short:'';
    get('timeMeta').textContent=count(tx)+' '+L.records+(valFmt?' · '+metricLabel()+' '+valFmt:'')+actorTag;
  }

  function setPeriod(a,b){
    a=Math.max(minYear,Math.min(maxYear,a));
    b=Math.max(minYear,Math.min(maxYear,b));
    if(a>b)[a,b]=[b,a];
    state.from=a;state.to=b;
    fromSel.value=rangeFrom.value=String(a);
    toSel.value=rangeTo.value=String(b);
    update();
  }

  function recomputeActorBase(){
    state.filteredRows=Atlas.filterRows(sales,state.actorGroup,state.actorRole);
    statsVienna=Atlas.yearStats(state.filteredRows,minYear,maxYear,0);
    statsSelectedKg=state.kg?Atlas.yearStats(state.filteredRows,minYear,maxYear,state.kg):null;
  }

  function update(){
    const a=state.from,b=state.to;
    get('reset').hidden=(a===minYear && b===maxYear);
    state.index=Atlas.index(state.filteredRows,a,b,{repeatOnly:state.repeatOnly});
    state.byArea=new Map();
    for(const entry of state.index.values()){
      if(!state.byArea.has(entry.kg))state.byArea.set(entry.kg,[]);
      state.byArea.get(entry.kg).push(entry);
    }
    for(const items of state.byArea.values())items.sort((x,y)=>y.sales[0][0]-x.sales[0][0] || y.sales[0][1]-x.sales[0][1]);
    state.areaStats=Atlas.areaStats(state.index);
    state.growthData=Atlas.areaGrowth(state.filteredRows,a,b,3);
    if(state.key && !state.index.has(state.key)){state.key=null;if(map)map.cancel();}
    syncSliderFill();
    syncLayersUI();
    renderChart();
    updateBadge();
    render();
    if(map)map.refresh();
  }

  // --- Live Stadt Wien OGD Address Service (CC BY 4.0, public, no private data stored) ---
  async function resolveAddress(key,worldX,worldY){
    const existing=state.addressByKey.get(key);
    if(existing)return existing;
    state.addressByKey.set(key,{kind:'loading'});
    if(state.key===key)render();
    try{
      const [lon,lat]=Atlas.toLonLat(worldX,worldY);
      const url='https://data.wien.gv.at/daten/OGDAddressService.svc/ReverseGeocode?location='+
        lon.toFixed(6)+','+lat.toFixed(6)+'&crs=EPSG:4326';
      const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),6000);
      const res=await fetch(url,{signal:ctl.signal,credentials:'omit'});
      clearTimeout(timer);
      if(!res.ok)throw Error('HTTP '+res.status);
      const data=await res.json();
      const feat=data && data.features && data.features[0];
      const p=feat && feat.properties;
      if(!p || !p.StreetName){
        state.addressByKey.set(key,{kind:'none'});
      }else{
        const dist=typeof p.Distance==='number'?p.Distance:0;
        const base=(p.StreetName+(p.StreetNumber?' '+p.StreetNumber:'')).trim();
        const plz=(p.PostalCode?p.PostalCode+' Wien':'Wien');
        if(dist<=45)state.addressByKey.set(key,{kind:'exact',base,plz,dist});
        else if(dist<=130)state.addressByKey.set(key,{kind:'near',base,plz,dist});
        else state.addressByKey.set(key,{kind:'far',base,plz,dist});
      }
    }catch(_){
      let bestName='', bestD=320;
      for(const [name,[,x1,y1,x2,y2]] of Object.entries(streets)){
        const d=Math.hypot((x1+x2)/2-worldX,(y1+y2)/2-worldY);
        if(d<bestD){bestD=d;bestName=name;}
      }
      state.addressByKey.set(key,bestName?{kind:'osm',base:bestName}:{kind:'offline'});
    }
    if(state.key===key)render();
    return state.addressByKey.get(key);
  }

  function scheduleAddressSearch(raw){
    clearTimeout(addrSearchTimer);
    const trimmed=raw.trim();
    if(trimmed.length<4 || !/[a-zäöüß]/i.test(trimmed) || !/\d/.test(trimmed)){
      if(liveAddresses.length){liveAddresses=[];render();}
      return;
    }
    const seq=++addrSearchSeq;
    addrSearchTimer=setTimeout(async()=>{
      try{
        const url='https://data.wien.gv.at/daten/OGDAddressService.svc/GetAddressInfo?Address='+
          encodeURIComponent(trimmed)+'&crs=EPSG:4326';
        const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),6000);
        const res=await fetch(url,{signal:ctl.signal,credentials:'omit'});
        clearTimeout(timer);
        if(!res.ok || seq!==addrSearchSeq)return;
        const data=await res.json();
        if(seq!==addrSearchSeq)return;
        const seen=new Set();
        liveAddresses=(data.features||[]).slice(0,5).map(f=>{
          const p=f.properties||{}, c=f.geometry&&f.geometry.coordinates;
          if(!c || !p.StreetName)return null;
          const base=(p.StreetName+(p.StreetNumber?' '+p.StreetNumber:'')).trim();
          const plz=p.PostalCode?p.PostalCode+' Wien':'Wien';
          const id=base+'|'+plz;
          if(seen.has(id))return null;
          seen.add(id);
          return {kind:'address',base,plz,sub:plz+(p.MunicipalitySubdivision?' · '+p.MunicipalitySubdivision:''),lon:c[0],lat:c[1]};
        }).filter(Boolean);
        render();
      }catch(_){/* Offline fallback */}
    },320);
  }

  function glyph(kg){
    const paths=areas[kg][2],xs=[],ys=[];
    for(const ring of paths)for(let i=0;i<ring.length;i+=2){xs.push(ring[i]);ys.push(ring[i+1]);}
    const x=Math.min(...xs),y=Math.min(...ys),width=Math.max(...xs)-x,height=Math.max(...ys)-y;
    const p=paths.map(r=>'M'+r.join(' ')+'Z').join(' ');
    return '<svg viewBox="'+[x-70,y-70,width+140,height+140].join(' ')+'"><path fill="#9ad1bc" stroke="#226b60" fill-rule="evenodd" vector-effect="non-scaling-stroke" style="stroke-width:1.2" d="'+p+'"/></svg>';
  }
  const glyphs={};
  function htmlRow(type,id,label,sub,valueHtml,hint,g,markerClass=''){
    return '<button class="row" data-type="'+type+'" data-id="'+safe(id)+'">'+
      (g?'<span class="marker'+(markerClass?' '+markerClass:'')+'">'+g+'</span>':'')+'<span class="name"><strong>'+safe(label)+'</strong><small>'+safe(sub)+'</small></span><span class="val">'+valueHtml+(hint?'<small>'+safe(hint)+'</small>':'')+'</span>'+icon('next')+'</button>';
  }
  function makeRow(item){
    const L=t();
    if(typeof item==='number'){
      if(!glyphs[item])glyphs[item]=glyph(item);
      if(state.priceMetric==='growth'){
        const g=state.growthData.byKg.get(item);
        const valHtml=g?'<span class="'+(g.growthPct<0?'neg':'pos')+'">'+safe(formatPct(g.growthPct))+'</span>':'–';
        const hint=g?(shortPrice(g.earlyMedian)+' → '+shortPrice(g.lateMedian)):'';
        return htmlRow('kg',item,areas[item][0],L.kg+' '+item+' · '+count(state.byArea.get(item).length)+' '+L.parcels,valHtml,hint,glyphs[item]);
      }
      const st=state.areaStats.get(item);
      const v=st?st[state.priceMetric]:0;
      const vFmt=v?(state.priceMetric==='sqm'?shortSqm(v):shortPrice(v)):count(state.byArea.get(item).length);
      return htmlRow('kg',item,areas[item][0],L.kg+' '+item+' · '+count(state.byArea.get(item).length)+' '+L.parcels,safe(vFmt),v?metricLabel():'',glyphs[item]);
    }
    if(typeof item==='string')return htmlRow('street',item,item,L.street,'','',icon('pin'));
    if(item && item.kind==='address')return htmlRow('address',JSON.stringify(item),item.base,L.address+' · '+item.sub,'','',icon('pin'),'addr');
    if(item && item.kind==='deal'){
      const sqmTxt=item.sqm>0?' · '+formatSqm(item.sqm):'';
      const perTxt=(item.sqm>0 && item.price>0)?' · '+formatPerSqm(item.price/item.sqm):'';
      const actorTxt=(item.seller||item.buyer)?' · '+L.actors[item.seller].short+' → '+L.actors[item.buyer].short:'';
      return htmlRow('plot',item.key,L.parcelNo+' '+item.number,areas[item.kg][0]+' · '+item.year+sqmTxt+actorTxt,safe(price(item.price)),perTxt?perTxt.slice(3):(L.kg+' '+item.kg),null);
    }
    if(item && item.kind==='repeat'){
      const e=item.entry;
      const gHtml=e.growthPct!==null?'<span class="'+(e.growthPct<0?'neg':'pos')+'">'+safe(formatPct(e.growthPct))+'</span>':safe(shortPrice(e.maxPrice));
      const span=e.firstSale&&e.lastSale&&e.firstSale[0]!==e.lastSale[0]?(e.firstSale[0]+' → '+e.lastSale[0]+' · '+shortPrice(e.firstSale[1])+' → '+shortPrice(e.lastSale[1])):(e.sales[0][0]+' · '+shortPrice(e.maxPrice));
      return htmlRow('plot',e.key,L.parcelNo+' '+e.number+' · '+e.sales.length+'×',areas[e.kg][0]+' · '+span,gHtml,e.distinctYears+' J.',null);
    }
    const [year,amount,,,sqm]=item.sales[0];
    const sqmSub=sqm>0?' · '+formatSqm(sqm):'';
    const perHint=(sqm>0 && amount>0 && state.priceMetric==='sqm')?formatPerSqm(amount/sqm):(year+(item.sales.length>1?' · +'+(item.sales.length-1):''));
    return htmlRow('plot',item.key,L.parcelNo+' '+item.number,areas[item.kg][0]+' · '+L.kg+' '+item.kg+sqmSub,safe(price(amount)),perHint,null);
  }
  function more(){
    const next=list.slice(shown,shown+36);
    if(!next.length)return;
    shown+=next.length;
    results.insertAdjacentHTML('beforeend',next.map(makeRow).join(''));
  }
  results.onscroll=()=>{if(results.scrollHeight-results.scrollTop-results.clientHeight<240)more();};
  let shareTimer=0;
  function buildShareHash(){
    const p=new URLSearchParams();
    if(state.key){
      p.set('p',state.key);
      const loc=map?map.getLocation(state.key):null;
      if(loc)p.set('xy',Math.round(loc[0])+','+Math.round(loc[1]));
    }else if(state.kg)p.set('kg',String(state.kg));
    if(state.from!==minYear || state.to!==maxYear)p.set('y',state.from+'-'+state.to);
    if(state.actorGroup){p.set('ag',String(state.actorGroup));if(state.actorRole!=='buyer')p.set('ar',state.actorRole);}
    if(state.priceMetric!=='median')p.set('m',state.priceMetric);
    if(state.viewMode!=='bars')p.set('v',state.viewMode);
    if(state.lang==='en')p.set('lang','en');
    const s=p.toString();
    return s?'#'+s:'';
  }
  function syncUrlHash(){
    try{
      const h=buildShareHash();
      const base=location.pathname+location.search;
      if(location.hash!==h)history.replaceState(null,'',h?base+h:base);
    }catch(_){}
  }
  async function copyShareLink(){
    const h=buildShareHash();
    const url=location.href.split('#')[0]+h;
    syncUrlHash();
    let ok=false;
    if(navigator.clipboard && navigator.clipboard.writeText){
      try{await navigator.clipboard.writeText(url);ok=true;}catch(_){}
    }
    if(!ok){
      const ta=document.createElement('textarea');
      ta.value=url;ta.style.cssText='position:fixed;opacity:0;pointer-events:none';
      document.body.appendChild(ta);ta.select();
      try{ok=document.execCommand('copy');}catch(_){}
      ta.remove();
    }
    const btn=get('shareBtn');
    if(btn && ok){
      const L=t();
      btn.classList.add('copied');
      btn.innerHTML=icon('share')+'<span>'+safe(L.shareCopied)+'</span>';
      clearTimeout(shareTimer);
      shareTimer=setTimeout(()=>{
        const b=get('shareBtn');
        if(b){b.classList.remove('copied');b.innerHTML=icon('share')+'<span>'+safe(t().shareLink)+'</span>';}
      },2000);
    }
  }
  function title(text,sub,back,extraHtml='',shareable=false){
    const L=t();
    const shareHtml=shareable?'<button id="shareBtn" type="button" class="share-btn" title="'+safe(L.shareLink)+'">'+icon('share')+'<span>'+safe(L.shareLink)+'</span></button>':'';
    heading.innerHTML='<div class="headingline">'+(back?'<button id="back" aria-label="'+safe(L.back)+'">'+icon('next')+'</button>':'')+'<h2>'+safe(text)+'</h2>'+shareHtml+'</div><div class="subhead">'+safe(sub)+'</div>'+extraHtml;
    if(back)get('back').onclick=goBack;
    if(shareable)get('shareBtn').onclick=copyShareLink;
  }

  function showDetails(item){
    const L=t();
    const rows=item.sales, max=Math.max(1,...rows.map(r=>r[1]));
    title(L.parcel+' '+item.number,areas[item.kg][0]+' · '+L.kg+' '+item.kg,true,'',true);
    const addr=formatAddress(state.addressByKey.get(item.key));
    const addrHtml='<div class="addr-card">'+icon('pin')+'<div><strong>'+safe(addr.label)+'</strong>'+(addr.sub?'<small>'+safe(addr.sub)+'</small>':'')+'</div></div>';
    const latest=rows.filter(r=>r[0]===rows[0][0]);
    const topLatest=latest[0];
    const latestSqm=topLatest[4]||0;
    const latestPer=(latestSqm>0 && topLatest[1]>0)?(topLatest[1]/latestSqm):0;
    const bevSqm=(map && map.isCadastreSettled(item.key))?map.getCadastreArea(item.key):0;
    // Detect major discrepancy between historical transaction area (Gst.Fl.) and current BEV polygon (e.g. post-sale subdivision)
    const refSale=rows.find(r=>(r[4]||0)>0 && r[1]>0)||rows.find(r=>(r[4]||0)>0);
    const refSqm=refSale?(refSale[4]||0):0;
    const refPer=(refSale && refSqm>0 && refSale[1]>0)?formatPerSqm(refSale[1]/refSqm):'';
    let areaAlertHtml='';
    if(bevSqm>0 && refSqm>0 && Math.abs(refSqm-bevSqm)>=50){
      if(refSqm/bevSqm>=2.2){
        areaAlertHtml='<div class="area-alert">'+L.areaMismatch(formatSqm(refSqm),formatSqm(bevSqm),safe(item.number),refPer)+'</div>';
      }else if(bevSqm/refSqm>=2.2){
        areaAlertHtml='<div class="area-alert">'+L.areaMismatchLarger(formatSqm(refSqm),formatSqm(bevSqm),safe(item.number),refPer)+'</div>';
      }
    }
    let detailSqmHtml='';
    if(latest.length===1 && latestSqm>0){
      detailSqmHtml='<div class="detail-sqm">'+safe(formatSqm(latestSqm)+(latestPer?' · '+formatPerSqm(latestPer):''))+'</div>';
    }else if(latest.length>1 && latestSqm>0){
      detailSqmHtml='<div class="detail-sqm">'+safe(price(topLatest[1])+' · '+formatSqm(latestSqm)+(latestPer?' · '+formatPerSqm(latestPer):''))+'</div>';
    }
    const cadLineHtml=bevSqm>0?'<div class="detail-cad">'+safe(L.cadastreArea(formatSqm(bevSqm)))+'</div>':'';
    let deltaHtml='';
    if(item.growthPct!==null && item.firstSale && item.lastSale){
      deltaHtml='<span class="delta'+(item.growthPct<0?' neg':'')+'">'+item.firstSale[0]+' → '+item.lastSale[0]+': '+formatPct(item.growthPct)+'</span>';
    }
    results.innerHTML=addrHtml+areaAlertHtml+
      '<div class="detail"><div class="small">'+(latest.length>1?L.entriesInYear:L.latestPrice)+rows[0][0]+'</div><div class="price">'+(latest.length>1?latest.length+' '+L.records:price(latest[0][1]))+'</div>'+detailSqmHtml+cadLineHtml+deltaHtml+'</div>'+
      '<h3>'+safe(L.pricesInPeriod)+'</h3>'+
      rows.map(([year,value,buyer,seller,sqm])=>{
        const per=(sqm>0 && value>0)?formatPerSqm(value/sqm):'';
        const sqmTag=sqm>0?'<span class="sqm-tag">'+safe(formatSqm(sqm)+(per?' · '+per:''))+'</span>':'';
        const actorInfo=(buyer||seller)?'<span class="actor-tag" title="'+safe(L.actors[seller].title+' → '+L.actors[buyer].title)+'">'+safe(L.actors[seller].short+' → '+L.actors[buyer].short)+'</span>':'';
        const metaRow=(sqmTag||actorInfo)?'<div class="obs-meta">'+sqmTag+actorInfo+'</div>':'';
        return '<div class="observation"><div class="summary"><span>'+year+'</span><strong>'+price(value)+'</strong></div>'+metaRow+'<div class="bar"><i style="width:'+Math.max(2,100*value/max)+'%;background:'+Atlas.priceColor(value)+'"></i></div></div>';
      }).join('')+
      '<p class="notice">'+safe(L.detailNotice)+'</p>';
  }

  function scopedIndex(){
    if(!state.kg)return state.index;
    const sub=new Map();
    for(const entry of (state.byArea.get(state.kg)||[]))sub.set(entry.key,entry);
    return sub;
  }

  function render(){
    const L=t();
    list=[];shown=0;results.innerHTML='';results.scrollTop=0;
    const term=norm(query.value);get('clear').hidden=!term;
    get('viewTabs').hidden=Boolean(state.key || term);
    if(state.key){showDetails(state.index.get(state.key));return;}
    if(term){
      const ids=names.filter(k=>state.byArea.has(k) && (norm(areas[k][0]).includes(term)||('0'+k).includes(term)));
      const streetNames=term.length<2?[]:roads.filter(r=>r[1].includes(term)).sort((a,b)=>a[1].indexOf(term)-b[1].indexOf(term)).map(r=>r[0]);
      const exact=[],prefix=[];
      const numeric=term.replace(/^kg\s*/,'').replace(/\s*(nr\.?|no\.?|:|,|\s)\s*/g,' ').trim().split(' ');
      if(numeric.length<=2 && numeric.every(s=>/^[0-9./]+$/.test(s))){
        for(const entry of state.index.values()){
          if(numeric.length===2 && entry.kg!==Number(numeric[0]))continue;
          const part=numeric[numeric.length-1];
          if(entry.number===part)exact.push(entry);
          else if(entry.number.startsWith(part))prefix.push(entry);
        }
      }
      list=[...liveAddresses,...ids,...exact,...streetNames,...prefix];
      title(L.searchTitle,L.matchesPeriod(count(list.length)),false);
    }else if(state.activeTab==='repeat'){
      const scope=scopedIndex();
      const allMulti=Atlas.repeatSales(scope,'count');
      const diffYears=allMulti.filter(e=>e.distinctYears>=2).length;
      const sorted=Atlas.repeatSales(scope,state.repeatSort);
      list=sorted.map(entry=>({kind:'repeat',entry}));
      const extra='<div class="subbar"><div class="seg" role="group">'+
        '<button id="repSortCount" class="'+(state.repeatSort==='count'?'active':'')+'">'+safe(L.repeatSortCount)+'</button>'+
        '<button id="repSortGrowth" class="'+(state.repeatSort==='growth'?'active':'')+'">'+safe(L.repeatSortGrowth)+'</button>'+
        '</div><button id="repMapToggle" class="pill-toggle'+(state.repeatOnly?' active':'')+'">'+safe(L.repeatMapOnly)+'</button></div>';
      const headingText=state.kg?(areas[state.kg][0]+' · '+L.repeatTitle):L.repeatTitle;
      title(headingText,L.repeatSub(count(allMulti.length),count(diffYears)),Boolean(state.kg),extra);
      get('repSortCount').onclick=()=>{state.repeatSort='count';render();};
      get('repSortGrowth').onclick=()=>{state.repeatSort='growth';render();};
      get('repMapToggle').onclick=()=>{state.repeatOnly=!state.repeatOnly;update();};
    }else if(state.activeTab==='top'){
      const scope=scopedIndex();
      list=Atlas.topDeals(scope,150);
      const headingText=state.kg?(areas[state.kg][0]+' · '+L.tabTop):L.topTitle;
      title(headingText,L.topSub(count(list.length)),Boolean(state.kg));
    }else if(state.kg){
      list=state.byArea.get(state.kg)||[];
      const st=state.areaStats.get(state.kg);
      const v=state.priceMetric==='growth'?(state.growthData.byKg.get(state.kg)?.growthPct??null):(st?st[state.priceMetric]:0);
      const valTxt=state.priceMetric==='growth'?(v!==null?' · '+L.growthShort+' '+formatPct(v):''):(v?' · '+metricLabel()+' '+(state.priceMetric==='sqm'?shortSqm(v):shortPrice(v)):'');
      title(areas[state.kg][0],L.kg+' '+state.kg+' · '+count(list.length)+' '+L.parcels+valTxt,true,'',true);
    }else{
      list=names.filter(k=>state.byArea.has(k));
      if(state.priceMetric==='growth'){
        list.sort((a,b)=>(state.growthData.byKg.get(b)?.growthPct??-1e9)-(state.growthData.byKg.get(a)?.growthPct??-1e9));
      }
      title(L.areasTitle,count(state.index.size)+' '+L.parcels+' · '+list.length+' '+L.areas,false);
    }
    more();
    if(!list.length)results.innerHTML='<p class="notice">'+safe(L.noMatches)+'</p>';
  }

  function area(kg){
    state.key=null;state.kg=kg;query.value='';liveAddresses=[];street='';
    statsSelectedKg=Atlas.yearStats(state.filteredRows,minYear,maxYear,kg);
    syncUrlHash();
    renderChart();render();map.goArea(kg);sheet(false);
  }
  function parcel(key,onMap=false,hintLoc=null){
    const item=state.index.get(key);
    if(!item)return;
    savedScroll=results.scrollTop;previousQuery=query.value;query.value='';liveAddresses=[];
    state.key=key;state.kg=item.kg;
    statsSelectedKg=Atlas.yearStats(state.filteredRows,minYear,maxYear,item.kg);
    syncUrlHash();
    renderChart();render();sheet(true);
    map.cancel();map.refresh();
    const loc=map.getLocation(key);
    if(loc)resolveAddress(key,loc[0],loc[1]);
    if(!onMap)map.locate(item,hintLoc);
  }
  function home(){
    query.value='';liveAddresses=[];state.kg=0;state.key=null;street='';
    statsSelectedKg=null;
    syncUrlHash();
    renderChart();render();map.home();sheet(false);
  }
  function goBack(){
    if(!state.key){
      state.kg=0;statsSelectedKg=null;syncUrlHash();renderChart();render();map.home();return;
    }
    query.value=previousQuery;state.key=null;
    if(state.activeTab!=='areas'){state.kg=0;statsSelectedKg=null;renderChart();}
    syncUrlHash();
    render();map.cancel();map.refresh();
    while(shown<list.length && shown*66<savedScroll+800)more();
    results.scrollTop=savedScroll;
  }

  // --- Time-travel playback (single-year default) ---
  function stopPlay(){
    if(!state.playing)return;
    clearInterval(playTimer);playTimer=0;state.playing=false;
    const L=t();
    get('play').classList.remove('playing');
    get('play').innerHTML=icon('play')+'<span>'+L.play+'</span>';
    get('play').setAttribute('aria-label',L.playAriaStart);
    updateBadge();
  }
  function stepPlay(){
    const mode=get('playMode').value;
    const nextTo=state.to+1;
    if(nextTo>maxYear){stopPlay();return;}
    if(mode==='single')setPeriod(nextTo,nextTo);
    else if(mode==='win5')setPeriod(Math.max(minYear,nextTo-4),nextTo);
    else setPeriod(minYear,nextTo);
    if(nextTo>=maxYear)stopPlay();
  }
  function startPlay(){
    const mode=get('playMode').value;
    const isRange=state.from!==state.to;
    if(state.to>=maxYear || (mode==='single' && isRange)){
      const start=(mode==='single' && state.from<maxYear && state.from>=1985)?state.from:1985;
      if(mode==='single')setPeriod(start,start);
      else if(mode==='win5')setPeriod(Math.max(minYear,start-4),start);
      else setPeriod(minYear,start);
    }
    state.playing=true;
    const L=t();
    get('play').classList.add('playing');
    get('play').innerHTML=icon('pause')+'<span>'+L.pause+'</span>';
    get('play').setAttribute('aria-label',L.playAriaStop);
    updateBadge();
    playTimer=setInterval(stepPlay,Math.round(780/speeds[speedIdx]));
  }
  get('play').onclick=()=>state.playing?stopPlay():startPlay();
  get('playMode').onchange=()=>{
    const mode=get('playMode').value;
    if(mode==='single')setPeriod(state.to,state.to);
    else if(mode==='win5')setPeriod(Math.max(minYear,state.to-4),state.to);
    else setPeriod(minYear,state.to);
  };
  get('playSpeed').onclick=()=>{
    speedIdx=(speedIdx+1)%speeds.length;
    get('playSpeed').textContent=speeds[speedIdx]+'×';
    if(state.playing){clearInterval(playTimer);playTimer=setInterval(stepPlay,Math.round(780/speeds[speedIdx]));}
  };

  // --- Interactive Chart scrub & hover readout ---
  let histAnchor=null;
  function yearFromPointer(e){
    const rect=histEl.getBoundingClientRect();
    const tPos=Math.max(0,Math.min(0.9999,(e.clientX-rect.left)/Math.max(1,rect.width)));
    return minYear+Math.floor(tPos*(maxYear-minYear+1));
  }
  histEl.onpointerdown=e=>{
    stopPlay();
    histEl.setPointerCapture(e.pointerId);
    histAnchor=yearFromPointer(e);
    hoverYear=histAnchor;
    setPeriod(histAnchor,histAnchor);
  };
  histEl.onpointermove=e=>{
    const y=yearFromPointer(e);
    if(hoverYear!==y){hoverYear=y;if(histAnchor===null)renderChart();}
    if(histAnchor!==null)setPeriod(Math.min(histAnchor,y),Math.max(histAnchor,y));
  };
  histEl.onpointerup=histEl.onpointercancel=()=>{histAnchor=null;};
  histEl.onpointerleave=()=>{hoverYear=null;renderChart();};

  // --- Dual range slider ---
  rangeFrom.oninput=()=>{stopPlay();const a=+rangeFrom.value;setPeriod(a,Math.max(a,+rangeTo.value));};
  rangeTo.oninput=()=>{stopPlay();const b=+rangeTo.value;setPeriod(Math.min(b,+rangeFrom.value),b);};
  fromSel.onchange=()=>{stopPlay();const a=+fromSel.value;setPeriod(a,Math.max(a,state.to));};
  toSel.onchange=()=>{stopPlay();const b=+toSel.value;setPeriod(Math.min(state.from,b),b);};
  get('reset').onclick=()=>{
    stopPlay();
    setPeriod(minYear,maxYear);
  };

  // --- Sidebar chart view toggle (Prices vs Count) ---
  function setChartMode(m){
    chartMode=m;
    get('metricPrice').classList.toggle('active',m==='price');
    get('metricPrice').setAttribute('aria-pressed',String(m==='price'));
    get('metricCount').classList.toggle('active',m==='count');
    get('metricCount').setAttribute('aria-pressed',String(m==='count'));
    renderChart();
  }
  get('metricPrice').onclick=()=>setChartMode('price');
  get('metricCount').onclick=()=>setChartMode('count');

  // --- Map price metric toggle (Median / Mean / Max / €/m² / Growth %) ---
  function setPriceMetric(pm){
    state.priceMetric=pm;
    for(const [id,key] of [['pmMedian','median'],['pmMean','mean'],['pmMax','max'],['pmSqm','sqm'],['pmGrowth','growth']]){
      get(id).classList.toggle('active',pm===key);
      get(id).setAttribute('aria-pressed',String(pm===key));
    }
    updateRampLabels();
    renderChart();
    updateBadge();
    render();
    syncUrlHash();
    if(map)map.refresh();
  }
  get('pmMedian').onclick=()=>setPriceMetric('median');
  get('pmMean').onclick=()=>setPriceMetric('mean');
  get('pmMax').onclick=()=>setPriceMetric('max');
  get('pmSqm').onclick=()=>setPriceMetric('sqm');
  get('pmGrowth').onclick=()=>setPriceMetric('growth');

  // --- Map view mode toggle (Preistürme vs Flächen) ---
  function setViewMode(mode){
    state.viewMode=mode;
    get('modeBars').classList.toggle('active',mode==='bars');
    get('modeBars').setAttribute('aria-pressed',String(mode==='bars'));
    get('modeFlat').classList.toggle('active',mode==='flat');
    get('modeFlat').setAttribute('aria-pressed',String(mode==='flat'));
    if(map)map.refresh();
  }
  get('modeBars').onclick=()=>setViewMode('bars');
  get('modeFlat').onclick=()=>setViewMode('flat');

  // --- Actor category & role filters ---
  function setActorRole(role){
    state.actorRole=role;
    for(const [id,key] of [['roleBuyer','buyer'],['roleSeller','seller'],['roleEither','either']]){
      get(id).classList.toggle('active',role===key);
      get(id).setAttribute('aria-pressed',String(role===key));
    }
    renderActorHint();
    if(state.actorGroup){recomputeActorBase();update();}
  }
  for(const [id,key] of [['roleBuyer','buyer'],['roleSeller','seller'],['roleEither','either']]){
    const btn=get(id);
    btn.onclick=()=>setActorRole(key);
    btn.onmouseenter=()=>{hoveredRole=key;renderActorHint();};
    btn.onmouseleave=()=>{hoveredRole=null;renderActorHint();};
  }

  for(const btn of get('actorChips').querySelectorAll('button')){
    const g=Number(btn.dataset.g);
    btn.onclick=()=>{
      state.actorGroup=(state.actorGroup===g && g!==0)?0:g;
      for(const b of get('actorChips').querySelectorAll('button')){
        const active=Number(b.dataset.g)===state.actorGroup;
        b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
      }
      renderActorHint();
      recomputeActorBase();
      update();
    };
    btn.onmouseenter=()=>{hoveredActor=g||null;renderActorHint();};
    btn.onmouseleave=()=>{hoveredActor=null;renderActorHint();};
  }
  get('actorHelpBtn').onclick=()=>{
    get('actorDialogBody').scrollTop=0;
    get('actorDialog').showModal();
  };
  get('closeActorDialog').onclick=()=>get('actorDialog').close();
  for(const dlg of [get('info'),get('actorDialog')]){
    dlg.onclick=e=>{if(e.target===dlg)dlg.close();};
  }

  // --- Analysis tabs (Districts / Repeat sales / Top deals) ---
  function setTab(tab){
    if(tab==='areas' && state.activeTab==='areas' && state.kg){
      state.kg=0;statsSelectedKg=null;renderChart();map.home();
    }
    state.activeTab=tab;
    for(const [id,key] of [['tabAreas','areas'],['tabRepeat','repeat'],['tabTop','top']]){
      get(id).classList.toggle('active',tab===key);
      get(id).setAttribute('aria-selected',String(tab===key));
    }
    render();
  }
  get('tabAreas').onclick=()=>setTab('areas');
  get('tabRepeat').onclick=()=>setTab('repeat');
  get('tabTop').onclick=()=>setTab('top');

  // --- Map overlay layers menu + lazy loader for city-context bundle ---
  const CONTEXT_KEYS=new Set(['districts','protected','municipal','bike','poiMarket','poiHospital','poiUni','poiSchool']);
  const BADGE_KEYS=['ubahn','ubahnPlan','sbahn','tram','bus','districts','protected','municipal','bike','poiMarket','poiHospital','poiUni','poiSchool'];
  let contextLoadPromise=null;
  function ensureContextLayers(){
    if(window.contextLayers)return Promise.resolve(true);
    if(contextLoadPromise)return contextLoadPromise;
    const msg=get('layerLoading');
    msg.textContent=t().layersLoading;msg.hidden=false;
    contextLoadPromise=new Promise(resolve=>{
      const s=document.createElement('script');
      s.src='context.js';
      s.onload=()=>{
        msg.hidden=true;
        if(map){map.ingestContext();map.refresh();}
        resolve(true);
      };
      s.onerror=()=>{
        msg.textContent=t().layersLoadErr;
        contextLoadPromise=null;
        resolve(false);
      };
      document.body.appendChild(s);
    });
    return contextLoadPromise;
  }
  function syncLayersUI(){
    const menu=get('layerMenu');
    for(const cb of menu.querySelectorAll('input[data-layer]')){
      cb.checked=!!state.layers[cb.dataset.layer];
    }
    for(const btn of get('poiChips').querySelectorAll('button[data-layer]')){
      const on=!!state.layers[btn.dataset.layer];
      btn.classList.toggle('active',on);
      btn.setAttribute('aria-pressed',String(on));
    }
    get('ubahnSub').hidden=!state.layers.ubahn;
    const activeCount=BADGE_KEYS.filter(k=>k==='ubahnPlan'?(state.layers.ubahn && state.layers.ubahnPlan):state.layers[k]).length;
    get('layersBadge').textContent=activeCount?String(activeCount):'';
    get('ubahnYearTag').textContent=(state.layers.ubahn && state.layers.ubahnTimeSync && state.to<maxYear)?('≤ '+state.to):'';
  }
  function setLayerMenuOpen(open){
    get('layerMenu').hidden=!open;
    get('layersBtn').setAttribute('aria-expanded',String(open));
  }
  get('layersBtn').onclick=e=>{
    e.stopPropagation();
    setLayerMenuOpen(get('layerMenu').hidden);
  };
  get('layerMenu').onclick=e=>e.stopPropagation();
  document.addEventListener('click',()=>{if(!get('layerMenu').hidden)setLayerMenuOpen(false);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && !get('layerMenu').hidden)setLayerMenuOpen(false);});
  for(const cb of get('layerMenu').querySelectorAll('input[data-layer]')){
    cb.onchange=()=>{
      const k=cb.dataset.layer;
      state.layers[k]=cb.checked;
      if(cb.checked && CONTEXT_KEYS.has(k))ensureContextLayers();
      syncLayersUI();
      if(map)map.refresh();
    };
  }
  for(const btn of get('poiChips').querySelectorAll('button[data-layer]')){
    btn.onclick=()=>{
      const k=btn.dataset.layer;
      state.layers[k]=!state.layers[k];
      if(state.layers[k])ensureContextLayers();
      syncLayersUI();
      if(map)map.refresh();
    };
  }
  get('layersReset').onclick=()=>{
    for(const k of BADGE_KEYS)state.layers[k]=false;
    syncLayersUI();
    if(map)map.refresh();
  };

  // --- Language switch (DE / EN) ---
  function setLang(lang){
    if(lang!=='de' && lang!=='en')return;
    state.lang=lang;
    try{localStorage.setItem('vienna_prices_lang',lang);}catch(_){}
    applyLanguage();
  }
  get('langDe').onclick=()=>setLang('de');
  get('langEn').onclick=()=>setLang('en');

  results.onclick=e=>{
    const row=e.target.closest('button.row');
    if(!row)return;
    const {type,id}=row.dataset;
    if(type==='kg')area(+id);
    if(type==='plot')parcel(id);
    if(type==='street'){
      street=id;query.value='';liveAddresses=[];state.key=null;
      const [,x,y,u,v]=streets[id];
      state.kg=names.find(k=>Atlas.inside(areas[k][2],(x+u)/2,(y+v)/2))||0;
      statsSelectedKg=state.kg?Atlas.yearStats(state.filteredRows,minYear,maxYear,state.kg):null;
      renderChart();render();map.goStreet(id);sheet(false);
    }
    if(type==='address'){
      const addr=JSON.parse(id);
      query.value='';liveAddresses=[];state.key=null;
      const [wx,wy]=Atlas.fromLonLat(addr.lon,addr.lat);
      state.kg=names.find(k=>Atlas.inside(areas[k][2],wx,wy))||0;
      statsSelectedKg=state.kg?Atlas.yearStats(state.filteredRows,minYear,maxYear,state.kg):null;
      renderChart();render();
      map.goPoint(wx,wy,addr.base,addr.plz);
      sheet(false);
    }
  };
  query.oninput=()=>{
    state.key=null;state.kg=0;statsSelectedKg=null;map.cancel();map.refresh();
    scheduleAddressSearch(query.value);
    renderChart();render();sheet(true);
  };
  query.onkeydown=e=>{
    if(e.key==='Enter'){const row=results.querySelector('.row');if(row)row.click();query.blur();}
    if(e.key==='Escape'){query.value='';liveAddresses=[];query.oninput();sheet(false);}
  };
  get('clear').onclick=()=>{query.value='';liveAddresses=[];query.oninput();query.focus();};
  get('brand').onclick=home;
  get('about').onclick=()=>{get('infoBody').scrollTop=0;get('info').showModal();};
  get('closeInfo').onclick=()=>get('info').close();

  // --- Deep-link restoration (#p=KG:GST or #kg=KG or ?p=... / ?kg=...&gst=...) ---
  function applyUrlParams(){
    const raw=location.hash.length>1?location.hash.slice(1):(location.search.length>1?location.search.slice(1):'');
    if(!raw)return;
    const p=new URLSearchParams(raw);
    const lang=p.get('lang');
    if(lang==='en'||lang==='de'){state.lang=lang;applyLanguage();}
    const v=p.get('v');
    if(v==='flat'||v==='bars')setViewMode(v);
    const m=p.get('m');
    if(['median','mean','max','sqm','growth'].includes(m))setPriceMetric(m);
    const ag=Number(p.get('ag')||0), ar=p.get('ar');
    if(ar==='buyer'||ar==='seller'||ar==='either')setActorRole(ar);
    if([1,2,3,4].includes(ag)){
      state.actorGroup=ag;
      for(const b of get('actorChips').querySelectorAll('button')){
        const active=Number(b.dataset.g)===state.actorGroup;
        b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
      }
      renderActorHint();recomputeActorBase();
    }
    const y=p.get('y');
    if(y && /^\d{4}-\d{4}$/.test(y)){
      const [ya,yb]=y.split('-').map(Number);
      setPeriod(ya,yb);
    }else if(ag){
      update();
    }
    const pKey=p.get('p')||(p.get('kg') && p.get('gst')?(p.get('kg')+':'+p.get('gst')):null);
    if(pKey){
      // Ensure shared parcel is visible even if a filter in the URL excluded it
      if(!state.index.has(pKey) && state.all.has(pKey)){
        state.actorGroup=0;
        for(const b of get('actorChips').querySelectorAll('button')){
          const active=Number(b.dataset.g)===0;
          b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
        }
        renderActorHint();recomputeActorBase();
        setPeriod(minYear,maxYear);
      }
      if(state.index.has(pKey)){
        const xyRaw=p.get('xy');
        let hintLoc=null;
        if(xyRaw && /^-?\d+,-?\d+$/.test(xyRaw))hintLoc=xyRaw.split(',').map(Number);
        parcel(pKey,false,hintLoc);
        return;
      }
    }
    const kgParam=Number(p.get('kg')||0);
    if(kgParam && areas[kgParam] && state.byArea.has(kgParam)){area(kgParam);}
  }
  window.addEventListener('hashchange',applyUrlParams);

  recomputeActorBase();
  update();
  map=createMap(state,{area,parcel,home,count,price,shortPrice,circlePrice,formatSqm,formatPerSqm,shortSqm,circleSqm,formatPct,resolveAddress,formatAddress,onLocated:()=>{syncUrlHash();},onCadastreReady:()=>{if(state.key)render();},t,metricLabel});
  applyLanguage();
  sheet(false);
  applyUrlParams();
})();
