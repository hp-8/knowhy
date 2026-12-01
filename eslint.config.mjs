import { config } from "@remotion/eslint-config-flat";

export default [
  ...[config].flat(),
  // ui/ is the web studio, not a composition: plain <img>/<video>/<audio> are correct there.
  { files: ["ui/**"], rules: { "@remotion/warn-native-media-tag": "off" } },
];
