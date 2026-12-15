import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { studentTheme as colors } from './StudentWorkflowShell';

export default function DepartmentForm({ department, onSave, onDelete, saving = false }) {
  const [code, setCode] = useState(department.code ?? '');
  const [name, setName] = useState(department.name ?? '');
  const isNew = department.isNew;
  const canSave = code.trim().length > 0 && name.trim().length > 0 && !saving;

  return (
    <View style={styles.body}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>DEPARTMENTS</Text>
        <Text style={styles.title}>{isNew ? 'Add department' : 'Edit department'}</Text>
        <Text style={styles.subtitle}>Update the record and save your changes.</Text>

        <View style={styles.formCard}>
          <Text style={styles.fieldLabel}>Department code</Text>
          <TextInput
            autoCapitalize="characters"
            onChangeText={setCode}
            placeholder="Enter department code"
            placeholderTextColor={colors.secondary}
            style={styles.input}
            value={code}
          />
          <Text style={styles.helperText}>
            Use a unique code of up to 20 characters, such as BSIT.
          </Text>

          <Text style={[styles.fieldLabel, styles.nameLabel]}>Full department name</Text>
          <TextInput
            onChangeText={setName}
            placeholder="Enter full department name"
            placeholderTextColor={colors.secondary}
            style={styles.input}
            value={name}
          />
        </View>

        {!isNew && (
          <View style={styles.deleteCard}>
            <Pressable
              accessibilityRole="button"
              onPress={onDelete}
              style={styles.deleteButton}
            >
              <Text style={styles.deleteButtonText}>Delete department</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSave }}
          disabled={!canSave}
          onPress={() => onSave({ code: code.trim().toUpperCase(), name: name.trim() })}
          style={[styles.saveButton, !canSave && styles.disabledButton]}
        >
          {saving ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Text style={styles.saveButtonText}>
              {isNew ? 'Create department' : 'Save changes'}
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 19,
    paddingTop: 27,
    paddingBottom: 18,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 11,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: 31,
    lineHeight: 39,
    fontWeight: '800',
    marginTop: 11,
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 3,
  },
  formCard: {
    padding: 15,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.white,
    marginTop: 16,
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 7,
  },
  input: {
    height: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    color: colors.text,
    fontSize: 15,
  },
  helperText: {
    color: colors.secondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  nameLabel: {
    marginTop: 18,
  },
  deleteCard: {
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.white,
    marginTop: 16,
  },
  deleteButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  deleteButtonText: {
    color: colors.blue,
    fontSize: 14,
    fontWeight: '800',
  },
  footer: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: colors.white,
  },
  saveButton: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.blue,
  },
  disabledButton: {
    opacity: 0.55,
  },
  saveButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
});
