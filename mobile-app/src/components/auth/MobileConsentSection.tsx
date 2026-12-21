import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ui } from '@/theme/ui';

export interface MobileConsentState {
  declared18Plus: boolean;
  birthYear: string;
  acceptedTerms: boolean;
  acceptedPrivacy: boolean;
  marketingConsent: boolean;
  promotionalNotificationsConsent: boolean;
}

export const INITIAL_MOBILE_CONSENT: MobileConsentState = {
  declared18Plus: false,
  birthYear: '',
  acceptedTerms: false,
  acceptedPrivacy: false,
  marketingConsent: false,
  promotionalNotificationsConsent: false,
};

function CheckboxRow({
  checked,
  onPress,
  label,
}: {
  checked: boolean;
  onPress: () => void;
  label: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={styles.row}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
    >
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked && <MaterialCommunityIcons name="check" size={14} color="#FFFFFF" />}
      </View>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

export function MobileConsentSection({
  value,
  onChange,
}: {
  value: MobileConsentState;
  onChange: (next: MobileConsentState) => void;
}) {
  const currentYear = new Date().getFullYear();
  const parsedYear = Number(value.birthYear);
  const isUnder18 = Boolean(value.birthYear.trim()) && Number.isFinite(parsedYear) && currentYear - parsedYear < 18;

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>AGE ELIGIBILITY & LEGAL CONSENTS</Text>

      <CheckboxRow
        checked={value.declared18Plus}
        onPress={() => onChange({ ...value, declared18Plus: !value.declared18Plus })}
        label="Age Declaration (18+ Required) *: I confirm that I am at least 18 years old and legally competent to contract."
      />

      <View style={styles.birthRow}>
        <Text style={styles.birthLabel}>Year of birth (optional):</Text>
        <TextInput
          value={value.birthYear}
          onChangeText={(text) => onChange({ ...value, birthYear: text.replace(/\D/g, '').slice(0, 4) })}
          placeholder="YYYY"
          keyboardType="number-pad"
          style={styles.birthInput}
        />
      </View>
      {isUnder18 && (
        <Text style={styles.errorText}>Users under 18 years of age cannot register on STITCHGRID.</Text>
      )}

      <CheckboxRow
        checked={value.acceptedTerms}
        onPress={() => onChange({ ...value, acceptedTerms: !value.acceptedTerms })}
        label="Terms & Conditions *: I accept the STITCHGRID Terms & Conditions, Terms of Service, and Buyer/Supplier Agreement."
      />

      <CheckboxRow
        checked={value.acceptedPrivacy}
        onPress={() => onChange({ ...value, acceptedPrivacy: !value.acceptedPrivacy })}
        label="Privacy Notice (DPDP Act, 2023) *: I have read the Privacy Policy and consent to processing my personal data for account and marketplace services."
      />

      <View style={styles.divider} />

      <CheckboxRow
        checked={value.marketingConsent}
        onPress={() => onChange({ ...value, marketingConsent: !value.marketingConsent })}
        label="Marketing Communications (Optional): Send me curated sourcing updates and newsletters."
      />

      <CheckboxRow
        checked={value.promotionalNotificationsConsent}
        onPress={() => onChange({ ...value, promotionalNotificationsConsent: !value.promotionalNotificationsConsent })}
        label="Promotional Notifications (Optional): Send me promotional offers and campaign alerts."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderColor: ui.border,
    backgroundColor: ui.canvas,
    borderRadius: 14,
    padding: 12,
    gap: 10,
    marginTop: 4,
  },
  heading: {
    fontSize: 11,
    fontWeight: '700',
    color: ui.accentPressed,
    letterSpacing: 0.6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  box: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: ui.borderStrong,
    backgroundColor: ui.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  boxChecked: {
    backgroundColor: ui.accent,
    borderColor: ui.accent,
  },
  label: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: ui.ink,
  },
  birthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 30,
  },
  birthLabel: {
    fontSize: 11,
    color: ui.muted,
  },
  birthInput: {
    width: 72,
    borderWidth: 1,
    borderColor: ui.border,
    borderRadius: 8,
    backgroundColor: ui.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 12,
    color: ui.ink,
  },
  errorText: {
    paddingLeft: 30,
    fontSize: 11,
    color: ui.danger,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: ui.border,
    marginVertical: 2,
  },
});
