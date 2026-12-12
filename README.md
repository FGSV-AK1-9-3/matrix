# Was ist SCENIC?

SCENIC steht für „Simulation Check for Events and Infrastructure Complexity". Es ist ein kostenloses, webbasiertes Werkzeug, mit dem sich in wenigen Minuten einschätzen lässt, ob für eine geplante Veranstaltung eine simulationsgestützte Analyse der Besucherströme empfehlenswert ist bzw. einen Mehrwert für die Planung bietet. Das Tool wird ergänzt um Informationen zum entwickelten Verfahren und Grundlagenwissen zu Simulationen.

Das Verfahren wurde vom Arbeitskreis 1.9.3 „Einsatz von Simulationen bei der Planung für und Steuerung von Menschenmengen“ der FGSV (Forschungsgesellschaft für Straßen- und Verkehrswesen e. V.) entwickelt, einem Gremium des Arbeitsausschusses 1.9 „Planung für und Steuerung von Menschenmengen".

![SCENIC](scenic.png)

Der Gesamtwert ergibt sich aus der Besuchendenzahl, die mit den Faktoren der Bereiche Veranstaltungsgelände, Gestalt, Beschaffenheit und Veranstaltungsverlauf multipliziert wird. Hinzu addiert wird ein Term aus den Zusatzpunkten zur Erfahrung, der mit den Faktoren des Besuchendenverhaltens multipliziert wird.

# Weiterentwicklen

Bevor du Änderungen einreichst, solltest du den Code formatieren und die End-to-End-Tests durchlaufen lassen.

## Code formatieren

Abhängigkeiten installieren und den Formatter ausführen:

```bash
npm ci

npm run format
```

## E2E-Tests

Für die End-to-End-Tests wird Playwright verwendet.
Nach der Installation der Abhängigkeiten muss Chromium einmalig eingerichtet werden, bevor die Tests gestartet werden können:

```bash
npm ci
npx playwright install chromium --with-deps

npm run test
```
