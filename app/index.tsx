import React, { useEffect, useCallback } from 'react';
import { Text, View, Image, Dimensions, TouchableOpacity, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@clerk/clerk-expo';
import colors from '../shared/color';
import * as WebBrowser from 'expo-web-browser'
import * as AuthSession from 'expo-auth-session'
import { useSSO } from '@clerk/clerk-expo'

export const useWarmUpBrowser = () => {
  useEffect(() => {
    // Only warm up browser on native platforms (iOS/Android)
    if (Platform.OS !== 'web') {
      // Preloads the browser for Android devices to reduce authentication load time
      // See: https://docs.expo.dev/guides/authentication/#improving-user-experience
      void WebBrowser.warmUpAsync()
      return () => {
        // Cleanup: closes browser when component unmounts
        void WebBrowser.coolDownAsync()
      }
    }
  }, [])
}

// Handle any pending authentication sessions
WebBrowser.maybeCompleteAuthSession()

export default function Index() {
  useWarmUpBrowser() // Use the `useSSO()` hook to access the `startSSOFlow()` method
  
  const screenWidth = Dimensions.get('screen').width;
  const router = useRouter();
  const { isSignedIn, isLoaded } = useAuth();
  const { startSSOFlow } = useSSO()

  const onPress = useCallback(async () => {
    try {
      // Start the authentication process by calling `startSSOFlow()`
      const { createdSessionId, setActive, signIn, signUp } = await startSSOFlow({
        strategy: 'oauth_google',
        // For web, defaults to current path
        // For native, you must pass a scheme, like AuthSession.makeRedirectUri({ scheme, path })
        // For more info, see https://docs.expo.dev/versions/latest/sdk/auth-session/#authsessionmakeredirecturioptions
        redirectUrl: AuthSession.makeRedirectUri(),
      })

      // If sign in was successful, set the active session
      if (createdSessionId) {
        setActive!({
          session: createdSessionId,
          navigate: async ({ session }) => {
            if (session?.currentTask) {
              // Check for tasks and navigate to custom UI to help users resolve them
              // See https://clerk.com/docs/custom-flows/overview#session-tasks
              console.log(session?.currentTask)
              return
            }
            router.push('/')
          },
        })
      } else {
        // If there is no `createdSessionId`,
        // there are missing requirements, such as MFA
        // Use the `signIn` or `signUp` returned from `startSSOFlow`
        // to handle next steps
      }
    } catch (err) {
      // See https://clerk.com/docs/custom-flows/error-handling
      // for more info on error handling
      console.error(JSON.stringify(err, null, 2))
    }
  }, [])

  useEffect(() => {
    if (isLoaded) {
      if (isSignedIn) {
        console.log('User is signed in');
      } else {
        console.log('User is signed out');
      }
    }
  }, [isSignedIn, isLoaded]);

  const handleGetStarted = () => {
    router.push('/');
  };

  if (!isLoaded) {
    return null; 
  }

  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20, 
      }}
    >
      <Image
        source={require('../assets/images/old_guitarist.jpg')} 
        style={{
          width: screenWidth * 0.25,
          height: screenWidth * 0.25,
          marginBottom: 20, 
        }}
      />
     
      <Text
        style={{
          fontSize: 16,
          textAlign: 'center',
          fontWeight: 'bold', 
          color: colors.primary,
        }}
      >
        Welcome
      </Text>

      <Text
        style={{
          fontSize: 14, 
          textAlign: 'center',
          color: colors.text, 
          marginTop: 10, 
        }}
      >
        Welcome aboard! We&apos;re Excited to Have You
      </Text>

      <TouchableOpacity
        style={{
          backgroundColor: colors.primary,
          paddingVertical: 10,
          paddingHorizontal: 30,
          borderRadius: 5,
          marginTop: 20,
          alignItems: 'center',
        }}
        onPress={handleGetStarted}
      >
        <Text
          style={{
            color: '#fff',
            fontSize: 16,
            fontWeight: 'bold',
            textAlign: 'center',
          }}
        >
          Get Started
        </Text>
      </TouchableOpacity>
    </View>
  );
}