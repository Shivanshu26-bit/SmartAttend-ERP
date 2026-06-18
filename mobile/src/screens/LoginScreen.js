import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  StyleSheet, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView, 
  TouchableOpacity, 
  Alert 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, TYPOGRAPHY, LAYOUT } from '../theme';
import Button from '../components/Button';
import Card from '../components/Card';
import { useAuthStore } from '../store/useAuthStore';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const { login, loading, error: serverError } = useAuthStore();

  const validateEmail = (val) => {
    if (!val) {
      setEmailError('Email address is required');
      return false;
    }
    const regex = /^\S+@\S+\.\S+$/;
    if (!regex.test(val)) {
      setEmailError('Please enter a valid email address');
      return false;
    }
    setEmailError('');
    return true;
  };

  const validatePassword = (val) => {
    if (!val) {
      setPasswordError('Password is required');
      return false;
    }
    setPasswordError('');
    return true;
  };

  const handleLogin = () => {
    const isEmailValid = validateEmail(email);
    const isPasswordValid = validatePassword(password);

    if (isEmailValid && isPasswordValid) {
      login(email.trim(), password);
    }
  };

  const handleForgotPassword = () => {
    Alert.alert('Forgot Password', 'University password reset service is coming soon. Please contact your campus IT Helpdesk.');
  };

  const handleContactSupport = () => {
    Alert.alert('Contact Support', 'Submit a support ticket on the ERP portal or email support@smartattend.edu.');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView 
        contentContainerStyle={styles.scrollContainer} 
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Ionicons name="school-outline" size={44} color={COLORS.primary} />
          </View>
          <Text style={styles.title}>SmartAttend</Text>
          <Text style={styles.subtitle}>Unified Student Attendance & ERP</Text>
          <Text style={styles.welcomeText}>Welcome back, please log in to continue</Text>
        </View>

        <Card style={styles.card}>
          {serverError && (
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle-outline" size={20} color={COLORS.error} />
              <Text style={styles.errorText}>{serverError}</Text>
            </View>
          )}

          <Text style={styles.label}>Email Address</Text>
          <View style={[styles.inputContainer, emailError ? styles.inputErrorBorder : null]}>
            <Ionicons name="mail-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={(val) => {
                setEmail(val);
                if (emailError) validateEmail(val);
              }}
              onBlur={() => validateEmail(email)}
              placeholder="student@university.edu"
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!loading}
            />
          </View>
          {emailError ? <Text style={styles.fieldError}>{emailError}</Text> : null}

          <Text style={styles.label}>Password</Text>
          <View style={[styles.inputContainer, passwordError ? styles.inputErrorBorder : null]}>
            <Ionicons name="lock-closed-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={(val) => {
                setPassword(val);
                if (passwordError) validatePassword(val);
              }}
              onBlur={() => validatePassword(password)}
              placeholder="••••••••"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              editable={!loading}
            />
            <TouchableOpacity 
              onPress={() => setShowPassword(!showPassword)} 
              style={styles.eyeBtn}
              accessibilityLabel={showPassword ? "Hide password" : "Show password"}
            >
              <Ionicons 
                name={showPassword ? "eye-off-outline" : "eye-outline"} 
                size={22} 
                color={COLORS.textSecondary} 
              />
            </TouchableOpacity>
          </View>
          {passwordError ? <Text style={styles.fieldError}>{passwordError}</Text> : null}

          <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotBtn}>
            <Text style={styles.forgotText}>Forgot Password?</Text>
          </TouchableOpacity>

          <Button
            title={loading ? "Verifying..." : "Sign In"}
            onPress={handleLogin}
            loading={loading}
            disabled={loading}
            style={styles.button}
          />
        </Card>

        <TouchableOpacity onPress={handleContactSupport} style={styles.supportBtn}>
          <Text style={styles.supportText}>Need Help? Contact Support</Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>v1.2.0 • SmartAttend ERP</Text>
          <View style={styles.footerLinks}>
            <TouchableOpacity><Text style={styles.footerLinkText}>Privacy Policy</Text></TouchableOpacity>
            <Text style={styles.footerLinkDivider}> • </Text>
            <TouchableOpacity><Text style={styles.footerLinkText}>Terms of Use</Text></TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primary + '15', // 15% opacity primary color for modern brand mark circle
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    ...TYPOGRAPHY.h1,
    color: COLORS.primary,
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  subtitle: {
    ...TYPOGRAPHY.bodySecondary,
    fontSize: 14,
    fontWeight: '500',
    marginTop: 2,
  },
  welcomeText: {
    ...TYPOGRAPHY.bodySecondary,
    fontSize: 13,
    marginTop: SPACING.md,
    color: COLORS.textSecondary,
  },
  card: {
    padding: SPACING.lg,
    borderRadius: LAYOUT.borderRadiusLarge || 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  label: {
    ...TYPOGRAPHY.bodySecondary,
    fontWeight: '600',
    fontSize: 14,
    color: COLORS.text,
    marginBottom: SPACING.xs,
    marginTop: SPACING.md,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: LAYOUT.touchTargetHeight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: LAYOUT.borderRadiusSmall,
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.md,
  },
  inputErrorBorder: {
    borderColor: COLORS.error,
  },
  inputIcon: {
    marginRight: SPACING.sm,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: COLORS.text,
  },
  eyeBtn: {
    padding: SPACING.xs,
  },
  fieldError: {
    color: COLORS.error,
    fontSize: 12,
    fontWeight: '500',
    marginTop: SPACING.xs,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.error + '12', // light alert banner background
    padding: SPACING.md,
    borderRadius: LAYOUT.borderRadiusSmall,
    marginBottom: SPACING.md,
    borderWidth: 0.5,
    borderColor: COLORS.error + '30',
  },
  errorText: {
    color: COLORS.error,
    fontSize: 14,
    fontWeight: '600',
    marginLeft: SPACING.sm,
    flex: 1,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginTop: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  forgotText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  button: {
    marginTop: SPACING.lg,
  },
  supportBtn: {
    alignSelf: 'center',
    marginTop: SPACING.xl,
    padding: SPACING.sm,
  },
  supportText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '500',
    textDecorationLine: 'underline',
  },
  footer: {
    alignItems: 'center',
    marginTop: SPACING.xl,
    marginBottom: SPACING.md,
  },
  footerText: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  footerLinks: {
    flexDirection: 'row',
    marginTop: SPACING.xs,
  },
  footerLinkText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '500',
  },
  footerLinkDivider: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
});
