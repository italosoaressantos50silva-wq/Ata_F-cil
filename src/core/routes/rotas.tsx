import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { GluestackUIProvider } from '@gluestack-ui/themed';
import { config } from '@gluestack-ui/config';
import { Ionicons } from '@expo/vector-icons';
import FlashMessage from 'react-native-flash-message';
import Home from '../../modules/home-module';
import Funcionario from '../../modules/funcionario-module';
import Reuniao from '../../modules/reuniao-module/screens';
import Addreuniao from '../../modules/reuniao-module/screens/add-reuniao';
import DetalhesReuniao from '../../modules/reuniao-module/screens/update-reuniao';
import { CORES } from '../theme/cores';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarInactiveTintColor: CORES.textoSecundario,
        tabBarActiveTintColor: CORES.azulPrincipal,
        tabBarActiveBackgroundColor: CORES.azulClaro,
        tabBarInactiveBackgroundColor: CORES.fundo,
        tabBarStyle: {
          height: 75,
          borderTopColor: CORES.amareloDestaque,
          borderTopWidth: 5
        },
        tabBarItemStyle:{
          height: '100%',
          overflow: 'hidden',
        },
      }}
    >
      <Tab.Screen
        name="Tipo"
        component={Home}
        options={{
          tabBarIcon: ({ color }) => (
            <Ionicons name="layers" size={26} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Funcionários"
        component={Funcionario}
        options={{
          tabBarIcon: ({ color }) => (
            <Ionicons name="people-outline" size={26} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Reunião"
        component={Reuniao}
        options={{
          tabBarIcon: ({ color }) => (
            <Ionicons name="calendar-outline" size={26} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export default function Rotas() {
  return (
    <GluestackUIProvider config={config}>
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
          }}
        >
          <Stack.Screen name="Home" component={Tabs} />
          <Stack.Screen name="Reuniao" component={Reuniao} />
          <Stack.Screen name="Funcionario" component={Funcionario} />
          <Stack.Screen name="Addreuniao" component={Addreuniao} />
          <Stack.Screen name="DetalhesReuniao" component={DetalhesReuniao} />
        </Stack.Navigator>
      </NavigationContainer>
      <FlashMessage
        position="top"
        style={{ borderRadius: 10, marginTop: 40, marginHorizontal: 20 }}
      />
    </GluestackUIProvider>
  );
}