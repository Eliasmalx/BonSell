import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { Alert, Linking } from 'react-native';
import { useState } from 'react';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedButton } from '@/components/themed-button';
import { LoadingState } from '@/components/states';
import { Spacing, Radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth-provider';
import { getSupabase } from '@/lib/supabase';
import { router } from 'expo-router';

export default function EditProfileScreen() {
  const { t } = useTranslation();
  const { user, refreshSession } = useAuth();
  const supabase = getSupabase();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState(user?.user_metadata?.full_name || '');
  const [areaId, setAreaId] = useState<string | null>(user?.user_metadata?.area_id?.toString() || null);
  const [bio, setBio] = useState(user?.user_metadata?.bio || '');
  const [phone, setPhone] = useState('');
  const [phoneRevealed, setPhoneRevealed] = useState(false);

  const areaOptions = [
    { id: 1, label: 'Kralendijk' },
    { id: 2, label: 'Rincon' },
    { id: 3, label: 'Playa' },
    { id: 4, label: 'Hato' },
    { id: 5, label: 'Antriol' },
    { id: 6, label: 'Nikiboko' },
    { id: 7, label: 'Sorobon' },
    { id: 8, label: 'Belnem' },
  ];

  const handleSave = async () => {
    if (!displayName.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const updates: Record<string, unknown> = {
        display_name: displayName.trim(),
        bio: bio.trim() || null,
      };
      if (areaId) updates.area_id = parseInt(areaId, 10);

      const { error: profileError } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', user?.id);

      if (profileError) throw profileError;

      if (phone.trim()) {
        const { error: contactError } = await supabase
          .from('profile_contact')
          .upsert({
            user_id: user?.id,
            phone_e164: phone.trim(),
            phone_revealed: phoneRevealed,
          });
        if (contactError) throw contactError;
      }

      await refreshSession();
      router.back();
    } catch {
      setError('No se pudo guardar el perfil. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    router.back();
  };

  return (
    <Screen title="Editar perfil">
      <ThemedView style={styles.container}>
        <ThemedText variant="muted" style={styles.subtitle}>
          Actualiza tu información de perfil
        </ThemedText>

        <ThemedTextInput
          label="Nombre visible"
          placeholder="Tu nombre"
          value={displayName}
          onChangeText={setDisplayName}
          autoCapitalize="words"
        />

        <ThemedText variant="label" style={styles.label}>
          Tu zona
        </ThemedText>
        <select
          value={areaId || ''}
          onChange={(e) => setAreaId(e.target.value)}
          style={styles.select}
        >
          <option value="">Selecciona tu zona</option>
          {areaOptions.map((a) => (
            <option key={a.id} value={String(a.id)}>
              {a.label}
            </option>
          ))}
        </select>

        <ThemedTextInput
          label="Bio"
          placeholder="Cuéntale a otros sobre ti"
          value={bio}
          onChangeText={setBio}
          multiline
          numberOfLines={3}
        />

        <ThemedText variant="label" style={styles.sectionLabel}>
          Teléfono (opcional)
        </ThemedText>
        <ThemedTextInput
          placeholder="+599 123 4567"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        <ThemedView style={styles.checkboxRow}>
          <input
            type="checkbox"
            checked={phoneRevealed}
            onChange={(e) => setPhoneRevealed(e.target.checked)}
            style={styles.checkbox}
          />
          <ThemedText variant="muted">Mostrar mi WhatsApp en anuncios</ThemedText>
        </ThemedView>

        <ThemedButton
          title={loading ? 'Guardando...' : 'Guardar cambios'}
          onPress={handleSave}
          disabled={loading || !displayName.trim()}
          fullWidth
        />

        <ThemedButton
          title="Cancelar"
          onPress={() => router.back()}
          variant="outline"
          fullWidth
        />

        {error && <ThemedText variant="muted" style={styles.error}>{error}</ThemedText>}
      </ThemedView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.three,
    paddingTop: Spacing.two,
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: Spacing.two,
  },
  label: {
    marginTop: Spacing.two,
  },
  sectionLabel: {
    marginTop: Spacing.four,
    marginBottom: Spacing.half,
  },
  select: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    borderWidth: 1,
    borderRadius: 8,
    backgroundColor: '#fff',
    color: '#000',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  checkbox: {
    width: 20,
    height: 20,
  },
  error: {
    textAlign: 'center',
    color: 'red',
  },
});