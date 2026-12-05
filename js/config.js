// Einstellungen zum leichten Regeln. Zahlen einfach ändern.
export const NPC = {
  EVIL_EVERY: 6,       // jeder X-te Passant ist böse (größer = weniger Böse)
  AGGRO_RANGE: 7,      // so nah muss man einem Bösen kommen, damit er angreift
  PROVOKED_RANGE: 30,  // wenn man ihn vorher angegriffen hat
  CHASE_SPEED: 5.5,    // Lauftempo beim Angriff (Spieler läuft 12)
  CHASE_MAX_TIME: 8,   // Sekunden, dann gibt er auf
  COOLDOWN: 45,        // Ruhe nach einem Angriff (Sekunden)
  MAX_ATTACKERS: 1,    // so viele greifen gleichzeitig an
  DAMAGE: 5,           // Schaden pro Schlag
  HIT_INTERVAL: 2,     // Sekunden zwischen Schlägen
};
