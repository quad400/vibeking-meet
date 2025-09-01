// App.js
import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar, Platform } from 'react-native';
import Test from './src/Test';
import JoinRoomScreen from './src/JoinRoom';
import ConferenceScreen from './src/Conference';

const Stack = createNativeStackNavigator();

const App = () => {
  useEffect(() => {
    // Set status bar style
    if (Platform.OS === 'ios') {
      StatusBar.setBarStyle('dark-content', true);
    }
  }, []);

  return (
    <NavigationContainer>
      <StatusBar barStyle="dark-content" backgroundColor="#f5f5f5" />
      <Stack.Navigator
        initialRouteName="JoinRoom"
        screenOptions={{
          headerStyle: {
            backgroundColor: '#f5f5f5',
          },
          headerTintColor: '#333',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        }}
      >
        <Stack.Screen
          name="JoinRoom"
          component={JoinRoomScreen}
          options={{
            title: 'Video Conference',
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="Conference"
          component={ConferenceScreen}
          options={{
            title: 'Conference',
            headerShown: false,
            gestureEnabled: false, // Prevent accidental swipe back
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default App;
