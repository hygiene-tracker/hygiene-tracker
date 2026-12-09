import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { logShower, type LogShowerRequest } from '@/services/showers';

type ProductKey = 'shampoo' | 'conditioner' | 'bodyWash' | 'exfoliant';

type ShowerLogFormProps = {
  onLogged: () => void;
};

const PRODUCTS: { key: ProductKey; label: string }[] = [
  { key: 'shampoo', label: 'Shampoo' },
  { key: 'conditioner', label: 'Conditioner' },
  { key: 'bodyWash', label: 'Body wash' },
  { key: 'exfoliant', label: 'Exfoliant' },
];

function getLocalDate(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function ShowerLogForm({ onLogged }: ShowerLogFormProps) {
  const [minutes, setMinutes] = useState('10');
  const [products, setProducts] = useState<Record<ProductKey, boolean>>({
    shampoo: false,
    conditioner: false,
    bodyWash: false,
    exfoliant: false,
  });
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function toggleProduct(product: ProductKey) {
    setProducts((current) => ({
      ...current,
      [product]: !current[product],
    }));
  }

  async function handleSubmit() {
    const duration = Number(minutes);

    if (!/^\d+$/.test(minutes) || duration < 1 || duration > 120) {
      setIsError(true);
      setMessage('Enter a duration between 1 and 120 minutes.');
      return;
    }

    setIsSubmitting(true);
    setMessage('');

    const request: LogShowerRequest = {
      minutes: duration,
      localDate: getLocalDate(),
      ...products,
    };

    const result = await logShower(request);

    setIsSubmitting(false);

    if (!result.ok) {
      setIsError(true);
      setMessage(result.message);
      return;
    }

    setIsError(false);
    setMessage('Shower logged successfully!');
    onLogged();
  }

  return (
    <ThemedView type="backgroundElement" style={styles.container}>
      <ThemedText type="subtitle" style={styles.formText}>Log a shower</ThemedText>

      <ThemedText type="smallBold" style={styles.formText}>Duration (minutes)</ThemedText>
      <TextInput
        accessibilityLabel="Shower duration in minutes"
        keyboardType="number-pad"
        value={minutes}
        onChangeText={setMinutes}
        placeholder="Enter minutes"
        placeholderTextColor="#B6E6EA"
        maxLength={3}
        editable={!isSubmitting}
        style={[
          styles.input,
          {
            color: '#F3FEFF',
            backgroundColor: '#086578',
            borderColor: '#64B7C2',
          },
        ]}
      />

      <ThemedText type="smallBold" style={styles.formText}>Products used</ThemedText>
      <View style={styles.products}>
        {PRODUCTS.map((product) => (
          <Pressable
            key={product.key}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: products[product.key] }}
            disabled={isSubmitting}
            onPress={() => toggleProduct(product.key)}
            style={styles.productOption}>
            <View
              style={[
                styles.checkbox,
                {
                  borderColor: '#4D9DA9',
                  backgroundColor: products[product.key] ? '#1B9B8A' : '#F3FEFF',
                },
              ]}>
              {products[product.key] && (
                <ThemedText style={styles.checkmark}>✓</ThemedText>
              )}
            </View>
            <ThemedText style={styles.formText}>{product.label}</ThemedText>
          </Pressable>
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        disabled={isSubmitting}
        onPress={handleSubmit}
        style={({ pressed }) => [
          styles.submitButton,
          (pressed || isSubmitting) && styles.pressed,
        ]}>
        <ThemedText type="smallBold" style={styles.submitText}>
          {isSubmitting ? 'Logging...' : 'Log shower'}
        </ThemedText>
      </Pressable>

      {message !== '' && (
        <ThemedText
          accessibilityLiveRegion="polite"
          accessibilityRole={isError ? 'alert' : undefined}
          style={isError ? styles.error : styles.success}>
          {message}
        </ThemedText>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.three,
    padding: Spacing.four,
    borderRadius: Spacing.three,
    backgroundColor: '#DDF7F3',
  },
  formText: {
    color: '#07505C',
  },
  input: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
    backgroundColor: '#086578',
    color: '#F3FEFF',
  },
  products: {
    gap: Spacing.two,
  },
  productOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.one,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderWidth: 1,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '700',
  },
  submitButton: {
    alignItems: 'center',
    backgroundColor: '#1B9B8A',
    borderRadius: Spacing.two,
    padding: Spacing.three,
  },
  submitText: {
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.7,
  },
  error: {
    color: '#B42318',
  },
  success: {
    color: '#16803C',
  },
});
