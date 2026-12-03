# Conventions UX/UI

Objectif : que personne ne soit interrompu, perdu ou obligé de deviner.

## Les règles à suivre

1. **Ne jamais interrompre sans raison.** Pas de déconnexion surprise, pas de boîte du navigateur,
   pas d'élément décoratif qui n'aide pas à agir.
2. **Toujours dire ce qui se passe.** Chaque action montre qu'elle est en cours, puis qu'elle a réussi
   ou échoué.
3. **Parler la langue de l'utilisateur.** Aucun code technique à l'écran (`HYBRID`, `PRIVATE`).
4. **Une erreur se voit à côté du champ**, en termes simples, avec la façon de la corriger. On ne
   signale pas une erreur avant que la saisie soit terminée, et le message disparaît une fois corrigé.
5. **Éviter l'erreur avant de la signaler** : listes de choix, valeurs par défaut, dates impossibles grisées.
6. **Ne rien faire ressaisir** et ne rien faire perdre : saisie conservée, retour à la page demandée.
7. **Laisser une sortie.** Annuler quand c'est possible ; sinon confirmer, seulement pour les actions
   graves (une confirmation partout finit par ne plus être lue).
8. **Un écran vide explique quoi faire** et propose le bouton pour le faire.
9. **La même chose se présente pareil partout** (composants de `apps/web/src/components/ui`).
10. **Accessible** : cible cliquable d'au moins 24 × 24 px, tout utilisable au clavier, contraste suffisant.

## Appliqué le 26/11/2026

| Besoin | À utiliser désormais |
| --- | --- |
| Confirmer une action grave | `confirmAction` (`stores/feedback.store`), jamais `window.confirm` |
| Dire qu'une action a réussi | automatique pour les mutations ; `notify` pour le reste ; `meta: { silent: true }` si inutile |
| Protéger une saisie | `<UnsavedChangesGuard when={…} />` (création et édition d'événement, marque) |
| Revenir après connexion | `RequireAuth` transmet `?next=` |
| Choisir un fuseau | `TimeZoneInput` |
| Liste déroulante | `Select` (`components/ui/field`), jamais `<select>` ni `<datalist>` natifs |
| Date, date et heure | `Input` avec `type="date"` ou `"datetime-local"` : ouvre le calendrier du site |
| Titre d'onglet | rien à faire : il reprend le `h1` de la page |
| Chargement | `LoadingState` (blocs gris) |

## Adresses (URL)

En français, explicites, et avec le nom lisible de l'événement plutôt que son identifiant. Elles sont
toutes dans `apps/web/src/lib/paths.ts` : ne pas écrire une adresse à la main ailleurs. Les anciennes
restent valables grâce à `lib/legacy-paths.ts`.

| Page | Adresse |
| --- | --- |
| Événement public, inscription | `/evenements/<nom>`, `/evenements/<nom>/inscription` |
| Connexion, nouveau compte | `/connexion`, `/creer-un-compte` |
| Espace d'une organisation | `/organisation/<org>/evenements/<nom>/inscrits` |
| Scanner à l'entrée | `/organisation/<org>/evenements/<nom>/scanner` |
| Console super admin | `/administration?onglet=organisations` |

## Reste à vérifier

- Aucun essai avec de vrais utilisateurs.
- Les formulaires non cités ci-dessus (formulaire d'inscription, réseau, résultats) ne préviennent pas
  avant de perdre la saisie.
- Contraste, clavier et taille des cibles n'ont pas été audités.

## Sources

- [Les 10 heuristiques d'utilisabilité, Nielsen Norman Group](https://nngroup.com/articles/ten-usability-heuristics/)
- [Erreurs dans les formulaires, Nielsen Norman Group](https://www.nngroup.com/articles/errors-forms-design-guidelines/)
- [Validation en cours de saisie, Baymard](https://baymard.com/research-articles/inline-form-validation)
- [Nouveautés WCAG 2.2, W3C](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
