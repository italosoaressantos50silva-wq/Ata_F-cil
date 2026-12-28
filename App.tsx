import Rotas from "./src/core/routes/rotas";
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function App() {
  return (
    <SafeAreaProvider>
      <Rotas/>
    </SafeAreaProvider>
  );
}