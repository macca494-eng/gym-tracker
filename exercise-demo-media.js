// Private bench pilot: complete, paired figures keyed by exact built-in exercise.
const repTraceBenchPair=movement=>Object.freeze({
  male:`assets/demos/${movement}-barbell-press-male-grip3.mp4`,
  female:`assets/demos/${movement}-barbell-press-female-grip3.mp4`
});
window.RepTraceExerciseDemoMedia=Object.freeze({
  "bench press":repTraceBenchPair("flat"),
  "incline bench press":repTraceBenchPair("incline")
});
