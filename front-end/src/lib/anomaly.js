// reason metninde geçen alan adlarına göre hangi değerlerin anomali olduğunu bulur.
// Örn. "gas_ppm beklenenden 4.2 std üzerinde" → { gas: true }
const FIELD_KEYS = { gas_ppm: 'gas', temp_c: 'temp', accel_rms: 'rms', accel_peak: 'peak' };

export function hitFields(packet) {
  const hits = {};
  if (!packet || !packet.is_anomaly || !packet.reason) return hits;
  for (const [field, key] of Object.entries(FIELD_KEYS)) {
    if (packet.reason.includes(field)) hits[key] = true;
  }
  return hits;
}

// Backend'in teknik reason metnini (field adları + yöntem jargonu) günlük bir
// cümleye çevirir; teknik yöntem adı ayrıca döndürülür, arayüz onu parantez
// içinde gösterir. Backend'deki f-string'lerin tam metnine göre eşleşir.
const FIELD_LABELS = {
  temp_c: 'Sıcaklık',
  gas_ppm: 'Gaz',
  accel_rms: 'İvme (RMS)',
  accel_peak: 'İvme (Tepe değer)',
};

function fieldLabelIn(reason) {
  for (const [field, label] of Object.entries(FIELD_LABELS)) {
    if (reason.includes(field)) return label;
  }
  return 'Ölçüm';
}

const REASON_PATTERNS = [
  {
    test: (r) => r.includes('sensör limitlerinin dışında'),
    method: 'Fiziksel Sınır',
    sentence: (field) => `${field}, sensörün fiziksel olarak ölçebileceği sınırların dışına çıktı.`,
  },
  {
    test: (r) => r.includes('birim değişti'),
    method: 'Ani Değişim',
    sentence: (field) => `${field}, bir önceki ölçüme göre çok ani bir şekilde değişti.`,
  },
  {
    test: (r) => r.includes('önce gelen paketten sonra geldi'),
    method: 'Zamanlama',
    sentence: () => 'Düğümden beklenenden çok daha hızlı, art arda veri geldi.',
  },
  {
    test: (r) => r.includes('takılmış olabilir'),
    method: 'Takılma',
    sentence: (field) => `${field} uzun süredir aynı değeri veriyor, sensör takılmış olabilir.`,
  },
  {
    test: (r) => r.includes('yavaşça kayıyor'),
    method: 'Kayma',
    sentence: (field) => `${field}, fark edilmeden yavaşça normalin dışına kayıyor.`,
  },
  {
    test: (r) => r.includes('z-skoru'),
    method: 'Z-Skoru',
    sentence: (field) => `${field}, son birkaç dakikanın ortalamasından anlamlı ölçüde uzaklaştı.`,
  },
  {
    test: (r) => r.includes('Isolation Forest'),
    method: 'Isolation Forest',
    sentence: () => 'Ölçümlerin birleşimi, daha önce hiç görülmemiş bir desen oluşturuyor.',
  },
];

/**
 * @param {string|null} reason
 * @returns {{ sentence: string, method: string, full: string } | null}
 */
export function explainReason(reason) {
  if (!reason) return null;
  const field = fieldLabelIn(reason);
  const match = REASON_PATTERNS.find((p) => p.test(reason));
  if (!match) return { sentence: reason, method: 'Anomali', full: reason };
  const sentence = match.sentence(field);
  return { sentence, method: match.method, full: `${sentence} (${match.method})` };
}
