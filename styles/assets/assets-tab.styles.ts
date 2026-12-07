import {
    StyleSheet,
    Platform,
} from "react-native";

export const assetsTabStyles = StyleSheet.create({
    container: { flex: 1 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 },
    headerTitle: { fontSize: 24, fontWeight: '800' as const },
    headerRight: { flexDirection: 'row', gap: 10 },
    iconBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
    listHeader: { paddingHorizontal: 20 },
    listTitle: { fontSize: 20, fontWeight: '700' as const, marginBottom: 12 },
    searchBox: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, height: 48, gap: 10, marginBottom: 16 },
    searchInput: { flex: 1, fontSize: 15 },
    colHeaders: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    colRight: { flexDirection: 'row', gap: 20 },
    colText: { fontSize: 13 },
    list: { paddingHorizontal: 20, paddingBottom: 20 },
    coinRow: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 8 },
    rank: { width: 28, fontSize: 14, textAlign: 'center' as const },
    logo: { width: 40, height: 40, borderRadius: 20, marginRight: 12 },
    info: { flex: 1 },
    name: { fontSize: 15, fontWeight: '600' as const },
    symbol: { fontSize: 12, marginTop: 2 },
    priceCol: { alignItems: 'flex-end' as const },
    price: { fontSize: 15, fontWeight: '600' as const },
    change: { fontSize: 12, marginTop: 2 },
});