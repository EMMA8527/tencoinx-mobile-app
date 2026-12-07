import React from 'react';
import {
  View, Text, StyleSheet, ScrollView,
} from 'react-native';
import { Stack } from 'expo-router';
import {
  Activity, CheckCircle, AlertTriangle,
  Server, Shield, CreditCard, Wallet, Bell,
  Wrench,
} from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useRemoteConfig, PlatformStatus } from '@/contexts/RemoteConfigContext';

const SERVICE_LIST: {
  name: string;
  icon: typeof Server;
  isUp: (status: PlatformStatus) => boolean;
}[] = [
  { name: 'Core Platform', icon: Server, isUp: () => true },
  {
    name: 'Payments',
    icon: Wallet,
    isUp: (s) => s.fiatDepositsEnabled && s.fiatWithdrawalsEnabled && s.fiatSendEnabled,
  },
  {
    name: 'Crypto',
    icon: Activity,
    isUp: (s) => s.tradingEnabled && s.cryptoDepositsEnabled && s.cryptoWithdrawalsEnabled,
  },
  { name: 'Cards', icon: CreditCard, isUp: (s) => s.cardsEnabled },
  { name: 'Verification', icon: Shield, isUp: () => true },
  { name: 'Notifications', icon: Bell, isUp: () => true },
];

export default function ServiceStatusScreen() {
  const { colors } = useTheme();
  const { platformStatus } = useRemoteConfig();

  const services = SERVICE_LIST.map((svc) => ({
    ...svc,
    affected: platformStatus.maintenanceMode || !svc.isUp(platformStatus),
  }));
  const affectedCount = services.filter((svc) => svc.affected).length;
  const allOperational = affectedCount === 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: 'Service Status' }} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.overallStatus, { backgroundColor: allOperational ? colors.success + '12' : '#F5A623' + '12', borderColor: allOperational ? colors.success + '30' : '#F5A623' + '30' }]}>
          {allOperational ? (
            <CheckCircle size={28} color={colors.success} />
          ) : (
            <AlertTriangle size={28} color="#F5A623" />
          )}
          <View style={styles.overallStatusInfo}>
            <Text style={[styles.overallStatusTitle, { color: allOperational ? colors.success : '#F5A623' }]}>
              {allOperational
                ? 'All Systems Operational'
                : platformStatus.maintenanceMode
                  ? 'Maintenance In Progress'
                  : 'Some Services Unavailable'}
            </Text>
            <Text style={[styles.overallStatusSub, { color: colors.textSecondary }]}>
              {allOperational
                ? 'All services are running normally'
                : `${affectedCount} service${affectedCount !== 1 ? 's' : ''} affected`}
            </Text>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Services</Text>
        <View style={styles.servicesGrid}>
          {services.map((svc) => {
            const Icon = svc.icon;
            return (
              <View
                key={svc.name}
                style={[styles.serviceCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={[styles.serviceIconWrap, { backgroundColor: svc.affected ? '#F5A623' + '18' : colors.success + '18' }]}>
                  <Icon size={18} color={svc.affected ? '#F5A623' : colors.success} />
                </View>
                <Text style={[styles.serviceName, { color: colors.text }]}>{svc.name}</Text>
                <View style={[styles.serviceStatusDot, { backgroundColor: svc.affected ? '#F5A623' : colors.success }]} />
                <Text style={[styles.serviceStatusText, { color: svc.affected ? '#F5A623' : colors.success }]}>
                  {svc.affected ? 'Degraded' : 'Operational'}
                </Text>
              </View>
            );
          })}
        </View>

        {platformStatus.maintenanceMode && (
          <View style={[styles.maintenanceBanner, { backgroundColor: colors.danger + '12', borderColor: colors.danger + '30' }]}>
            <Wrench size={18} color={colors.danger} />
            <View style={styles.maintenanceBannerInfo}>
              <Text style={[styles.maintenanceBannerTitle, { color: colors.danger }]}>Platform Maintenance Mode</Text>
              <Text style={[styles.maintenanceBannerDesc, { color: colors.textSecondary }]}>
                {platformStatus.maintenanceMessage || 'The platform is currently under maintenance.'}
              </Text>
            </View>
          </View>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16 },
  overallStatus: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 14, borderWidth: 1, marginBottom: 20 },
  overallStatusInfo: { flex: 1 },
  overallStatusTitle: { fontSize: 16, fontWeight: '800' as const },
  overallStatusSub: { fontSize: 12, marginTop: 2 },
  sectionTitle: { fontSize: 17, fontWeight: '800' as const, marginBottom: 12, marginTop: 8 },
  servicesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  serviceCard: { width: '47%' as any, borderRadius: 12, padding: 14, borderWidth: 1, alignItems: 'center', gap: 6, flexGrow: 1, flexBasis: '46%' },
  serviceIconWrap: { width: 38, height: 38, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  serviceName: { fontSize: 13, fontWeight: '700' as const },
  serviceStatusDot: { width: 7, height: 7, borderRadius: 4 },
  serviceStatusText: { fontSize: 11, fontWeight: '600' as const },
  maintenanceBanner: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 16 },
  maintenanceBannerInfo: { flex: 1 },
  maintenanceBannerTitle: { fontSize: 14, fontWeight: '700' as const },
  maintenanceBannerDesc: { fontSize: 12, marginTop: 4, lineHeight: 18 },
});
