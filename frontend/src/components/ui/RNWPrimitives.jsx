import { StyleSheet, Text, View } from "react-native-web";

export function NativeSurface({ children, style, ...props }) {
  return <View style={[styles.surface, style]} {...props}>{children}</View>;
}

export function NativeLabel({ children, style, ...props }) {
  return <Text style={[styles.label, style]} {...props}>{children}</Text>;
}

const styles = StyleSheet.create({
  surface: { borderRadius: 16, backgroundColor: "#141a23", borderWidth: 1, borderColor: "#29313d", padding: 16 },
  label: { color: "#f5f7fb", fontSize: 14, fontWeight: "600" },
});
