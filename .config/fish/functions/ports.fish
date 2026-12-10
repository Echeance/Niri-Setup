function ports --description 'Ports en écoute et programmes associés'
    ss -tulpn | awk 'NR==1 || /LISTEN|UNCONN/' | column -t
end
