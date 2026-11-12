import { useEffect } from 'react';
import { ARView } from './components/ARView';
import { DishSheet } from './components/DishSheet';
import { MenuScreen } from './components/MenuScreen';
import { dishById } from './data/menu';
import { canGoBackInternal, navigate, useHashRoute } from './hooks/useHashRoute';
import { useThumbnails } from './hooks/useThumbnails';
import { getARCapability } from './three/ar';

export function App() {
  const route = useHashRoute();
  const thumbnails = useThumbnails();
  const dish = route.name === 'menu' ? undefined : dishById(route.id);

  useEffect(() => {
    void getARCapability();
  }, []);

  useEffect(() => {
    document.title = dish ? `${dish.name} · Távola` : 'Távola — Cardápio 3D';
  }, [dish]);

  useEffect(() => {
    if (route.name !== 'menu' && !dish) navigate('', true);
  }, [route, dish]);

  const closeDish = () => {
    if (canGoBackInternal()) {
      window.history.back();
    } else {
      navigate('', true);
    }
  };

  const closeAR = () => {
    if (canGoBackInternal()) {
      window.history.back();
    } else if (dish) {
      navigate(`prato/${dish.id}`, true);
    } else {
      navigate('', true);
    }
  };

  return (
    <>
      <MenuScreen
        thumbnails={thumbnails}
        onOpenDish={(id) => navigate(`prato/${id}`)}
        hiddenFromAssistive={route.name !== 'menu'}
      />
      {route.name === 'dish' && dish && (
        <DishSheet
          dish={dish}
          onClose={closeDish}
          onView3D={() => navigate(`ar/${dish.id}`)}
        />
      )}
      {route.name === 'ar' && dish && <ARView dish={dish} onClose={closeAR} />}
      <div className="grain" aria-hidden="true" />
    </>
  );
}

export default App;
