import React, { useEffect, useRef, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';
import { Asset } from 'expo-asset';
import * as Font from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { ProfileProvider, useProfile } from './src/context/ProfileContext';
import { PointsProvider } from './src/context/PointsContext';
import { MetricsProvider } from './src/context/MetricsContext';
import { MathProvider } from './src/context/MathContext';
import { CountingProvider } from './src/context/CountingContext';
import { HomeScreen } from './src/screens/HomeScreen';
import { LetterGridScreen } from './src/screens/LetterGridScreen';
import { TracingScreen } from './src/screens/TracingScreen';
import { ChestScreen } from './src/screens/ChestScreen';
import { RecognitionScreen } from './src/screens/RecognitionScreen';
import { ProfileSetupScreen } from './src/screens/ProfileSetupScreen';
import { ProfileSwitcherScreen } from './src/screens/ProfileSwitcherScreen';
import { ParentDashboardScreen } from './src/screens/ParentDashboardScreen';
import { PlacementScreen } from './src/screens/PlacementScreen';
import { MultiplicationSetupScreen } from './src/screens/MultiplicationSetupScreen';
import { MultiplicationScreen } from './src/screens/MultiplicationScreen';
import { CountingScreen } from './src/screens/CountingScreen';
import { LoadingScreen } from './src/components/LoadingScreen';
import { RootStackParamList } from './src/types/navigation';
import { initSounds } from './src/utils/sounds';
import { BACKGROUND_ASSETS } from './src/data/backgroundAssets';
import { LETTER_ART_ASSETS } from './src/data/letterArtAssets';
import { LETTER_DESIGN_ASSETS } from './src/data/letterDesignAssets';
import { CHEST_ASSETS } from './src/data/chestAssets';

SplashScreen.preventAutoHideAsync().catch(() => {});

const Stack = createNativeStackNavigator<RootStackParamList>();

const BG_IMAGES     = Object.values(BACKGROUND_ASSETS).filter(Boolean);
const LETTER_IMAGES = [...Object.values(LETTER_ART_ASSETS), ...Object.values(LETTER_DESIGN_ASSETS)].filter(Boolean);
const REWARD_IMAGES = Object.values(CHEST_ASSETS).flatMap(({ closed, open }) => [closed, open]).filter(Boolean);
const TOTAL_STEPS   = 1 + BG_IMAGES.length + LETTER_IMAGES.length + REWARD_IMAGES.length + 1;

// Renders the correct navigator based on whether onboarding is needed
function AppNavigator() {
  const { needsOnboarding, isProfileLoading } = useProfile();

  if (isProfileLoading) return null;

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {needsOnboarding ? (
        <>
          <Stack.Screen
            name="ProfileSetup"
            component={ProfileSetupScreen}
            initialParams={{ isOnboarding: true }}
          />
          <Stack.Screen name="Placement" component={PlacementScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name="Home"           component={HomeScreen} />
          <Stack.Screen name="LetterGrid"     component={LetterGridScreen} />
          <Stack.Screen name="Trace"          component={TracingScreen} />
          <Stack.Screen name="Recognition"    component={RecognitionScreen} />
          <Stack.Screen name="Placement"      component={PlacementScreen} />
          <Stack.Screen name="ProfileSetup"   component={ProfileSetupScreen} />
          <Stack.Screen name="ProfileSwitcher" component={ProfileSwitcherScreen} />
          <Stack.Screen name="ParentDashboard"      component={ParentDashboardScreen} />
          <Stack.Screen name="MultiplicationSetup" component={MultiplicationSetupScreen} />
          <Stack.Screen name="Multiplication"      component={MultiplicationScreen} />
          <Stack.Screen name="Counting"            component={CountingScreen} />
          <Stack.Screen
            name="Chest"
            component={ChestScreen}
            options={{ presentation: 'modal' }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  const [appReady, setAppReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus]     = useState('Loading…');
  const doneRef = useRef(0);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    doneRef.current = 0;
    let cancelled = false;

    const tick = () => {
      if (cancelled) return;
      doneRef.current += 1;
      setProgress(Math.min(doneRef.current / TOTAL_STEPS, 1));
    };

    (async () => {
      try { await Font.loadAsync({ FredokaOne: require('./assets/fonts/FredokaOne-Regular.ttf') }); } catch (_) {}
      tick();

      if (cancelled) return;
      setStatus('Downloading backgrounds…');
      await Promise.all(BG_IMAGES.map(src => Asset.loadAsync(src).then(tick).catch(tick)));

      if (cancelled) return;
      setStatus('Downloading letters…');
      await Promise.all(LETTER_IMAGES.map(src => Asset.loadAsync(src).then(tick).catch(tick)));

      if (cancelled) return;
      setStatus('Downloading rewards…');
      await Promise.all(REWARD_IMAGES.map(src => Asset.loadAsync(src).then(tick).catch(tick)));

      if (cancelled) return;
      setStatus('Loading sounds…');
      await initSounds().catch(() => {});
      tick();

      if (!cancelled) setAppReady(true);
    })().catch(() => { if (!cancelled) setAppReady(true); });

    return () => { cancelled = true; };
  }, []);

  if (!appReady) return <LoadingScreen progress={progress} status={status} />;

  return (
    <GestureHandlerRootView style={styles.root}>
      <ProfileProvider>
        <PointsProvider>
          <MetricsProvider>
            <MathProvider>
            <CountingProvider>
              <NavigationContainer>
                <AppNavigator />
              </NavigationContainer>
            </CountingProvider>
            </MathProvider>
          </MetricsProvider>
        </PointsProvider>
      </ProfileProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
