## Teams Meeting Exporter

**Exportez en un clic les transcriptions Teams et l’audio des enregistrements SharePoint Stream — sans faire défiler la page.** Cochez les éléments souhaités pour sauvegarder **TXT / VTT / JSON** (avec découpage par intervenant en option) et l’audio **M4A / WAV**, avec détection automatique, marquage manuel et **tableau d’historique prêt pour l’IA**.

1. Installez [Tampermonkey](https://www.tampermonkey.net/), cliquez sur **Installer ce script** en haut de cette page et confirmez dans Tampermonkey.
2. Actualisez le récapitulatif Teams ou l’enregistrement Stream et ouvrez la transcription (lancez la lecture ou actualisez une fois sur Stream pour charger l’audio).
3. Cochez **Transcription** et/ou **Audio** (cliquez sur le titre d’une ligne pour régler **TXT / VTT / JSON**, le découpage par intervenant ou **M4A / WAV**), puis cliquez sur le bouton **Export en un clic**.
4. **Détection auto & marquage manuel** : les réunions déjà exportées restent silencieuses. Pour une ancienne réunion déjà sauvegardée, cliquez sur **Déjà téléchargé ? Marquer manuel**.
5. **Vue tableau (`🕒`)** : filtrez par **Script / Manuel**, copiez en un clic le tableau Markdown (**Copier pour IA**) ou exportez en **TXT / CSV**.

Si **Prêt** n’apparaît pas, essayez **Exporter**. Si **Collecter par défilement** est proposé, mettez la vidéo en pause et gardez l’onglet au premier plan.

![Panneau clair et sombre avec export en un clic et détection auto](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/ui-showcase.png)

![Tableau d’historique local prêt à copier pour IA ou exporter en TXT / CSV](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/history-table.png)

### À copier dans un assistant IA capable de piloter le navigateur

```text
Installe Teams Meeting Exporter dans mon profil de navigateur actuel.
La page du projet est https://github.com/kongdayan/teams-transcript-exporter
Si Tampermonkey manque, passe par https://www.tampermonkey.net/ pour ouvrir la boutique officielle
du navigateur et lancer l’installation. Laisse-moi confirmer les autorisations.
Ouvre https://greasyfork.org/fr/scripts/593870-teams-transcript-exporter
Vérifie le n° 593870, l’auteur wild goose et le nom « Exportateur de transcription Teams ».
Clique sur « Installer ce script » et termine dans Tampermonkey. Évite les doublons.
Vérifie dans le tableau de bord qu’une seule copie est active et indique sa version.
Arrête-toi en cas de restriction. N’ouvre aucune réunion et ne télécharge rien de la réunion.
```

Les fichiers et métadonnées d’historique sont créés localement dans le navigateur. Ne conservez que les contenus autorisés. L’export vidéo et l’analyse IA intégrée sont prévus.

[GitHub](https://github.com/kongdayan/teams-transcript-exporter) · MIT · wild goose · Projet indépendant, sans affiliation avec Microsoft.
