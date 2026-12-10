## Résumé

Exportez les transcriptions de réunions Microsoft Teams et SharePoint Stream en **TXT**, **WebVTT** ou **JSON** via une barre flottante **Microsoft Fluent 2**, même lorsque le bouton de téléchargement intégré est indisponible.

- **Interface Fluent 2 / Teams** : Barre acrylique translucide, adaptation automatique au thème clair/sombre, barre de progression en direct et mode pastille réduite en un clic.
- **6 langues intégrées** : Détection automatique de la langue de la page ou du navigateur (**English, 简体中文, Français, Deutsch, 한국어, 日本語**), sans sélecteur manuel.
- **100 % local et confidentiel** : Tout le traitement s'effectue dans votre navigateur. Aucune donnée de réunion n'est envoyée à un serveur tiers.

## Utilisation

1. Ouvrez un récapitulatif de réunion Teams ou un enregistrement SharePoint Stream et affichez l'onglet **Transcription**.
2. Effacez le champ de recherche de la transcription. Pour la collecte DOM, mettez la vidéo en pause et gardez l'onglet au premier plan.
3. Sélectionnez un ou plusieurs formats (`TXT`, `VTT`, `JSON`), puis cliquez sur **Exporter** pour générer tous les fichiers en une seule collecte. La progression s'affiche en direct et peut être annulée à tout moment.
   Déplacez la barre avec la poignée à six points, ou faites glisser la pastille réduite. Les formats et la position sont enregistrés localement.
4. Cliquez sur le bouton de réduction (`—`) pour replier la barre en icône flottante compacte.

## Intégralité et formats

- Privilégie les données structurées natives de Teams ; en cas d'indisponibilité, bascule automatiquement sur le défilement de la liste virtuelle avec identifiants stables, vérification du total et de la continuité, nouvelle passe lente en cas de trous et restauration du défilement.
- Prend en charge JSON et WebVTT (`text/vtt`) natifs et fusionne les pages automatiquement : contrôle HTTPS/hôte, détection des boucles et limite de 50 pages. Les requêtes longues utilisent des délais par étape et jusqu’à trois nouvelles tentatives en cas d’erreur temporaire.
- La collecte DOM est suspendue dans les onglets masqués et reprend au premier plan, avec Screen Wake Lock si disponible. Si la vérification échoue après la collecte d’entrées, un export incomplet explicite avec suffixe `-partial` est proposé ; pas après une annulation, un changement de réunion, une recherche active ou une vidéo en lecture.
- Si le total n'est pas fourni par la page, l'export est explicitement marqué `unverified`.
- **TXT** et **JSON** conservent les événements de réunion ; **VTT** n'inclut que les prises de parole.

## Installation IA et liens

- [Code source et versions GitHub](https://github.com/kongdayan/teams-transcript-exporter)
- [Guide d'installation automatique par IA (`llms.txt`)](https://github.com/kongdayan/teams-transcript-exporter/blob/main/llms.txt)
- [Signaler un problème](https://github.com/kongdayan/teams-transcript-exporter/issues)

## Avertissement

N'exportez que les contenus auxquels vous êtes autorisé à accéder et que vous avez le droit de conserver. Ne publiez jamais de transcriptions confidentielles, de cookies ou de liens signés dans un ticket public. Distribué **TEL QUEL** sous [licence MIT](https://github.com/kongdayan/teams-transcript-exporter/blob/main/LICENSE) par **wild goose** ; non affilié à Microsoft Corporation.
