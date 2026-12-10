function meteo --description 'Météo (wttr.in) — meteo [ville]'
    curl -fsS "wttr.in/$(string escape --style=url -- "$argv")?lang=fr&M&F&2" ; or echo "météo indisponible"
end
