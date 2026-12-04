import type { BlogCategory } from '../../api/database.types.js';

export interface BlogArticle {
  id: string;
  slug: string;
  title: string;
  category: BlogCategory;
  excerpt: string;
  content_md: string;
  read_time_min: number;
  author_name: string;
  tags: string[];
  featured: boolean;
  published_at: string;
}

export const BLOG_CATEGORY_META: Record<
  BlogCategory,
  { label: string; route: string; colorVar: string; headline: string; description: string }
> = {
  alimentacion: {
    label: 'Alimentación',
    route: '/alimentacion',
    colorVar: 'var(--fl-carbs)',
    headline: 'Alimentación y ciencia nutricional',
    description: 'Etiquetado NOM-051 en México, macronutrientes, densidad calórica y decisiones informadas.',
  },
  recomendaciones: {
    label: 'Recomendaciones',
    route: '/recomendaciones',
    colorVar: 'var(--fl-fat)',
    headline: 'Recomendaciones prácticas para tu día',
    description: 'Meal prep inteligente en México, saciedad en déficit, hábitos y Score Nutricional.',
  },
  fitlife: {
    label: 'App FitLife+',
    route: '/fitlife',
    colorVar: 'var(--fl-protein)',
    headline: 'Ecosistema FitLife+',
    description: 'Novedades de la app móvil, Pequeño Fit, Mi Despensa, compras reales y Chef IA.',
  },
};

export const SEED_BLOG_ARTICLES: BlogArticle[] = [
  {
    id: 'seed-blog-1',
    slug: 'guia-sellos-nom-051-mexico',
    title: 'Guía definitiva de los sellos NOM-051 en México: lee etiquetas como experto',
    category: 'alimentacion',
    excerpt:
      'Aprende qué umbrales activan cada octágono negro en el súper mexicano y por qué un alimento natural como las almendras o los cacahuates puede tener densidad calórica alta sin ser ultraprocesado.',
    read_time_min: 6,
    author_name: 'Dra. Mariana Morales · Nutrición Clínica',
    tags: ['NOM-051', 'Etiquetado', 'México', 'Supermercado'],
    featured: true,
    published_at: '2026-11-21T16:00:00Z',
    content_md: `## ¿Por qué existen los sellos de advertencia NOM-051?

Desde su entrada en vigor en México, la norma **NOM-051-SCFI/SSA1** transformó la forma en la que evaluamos cualquier producto empacado en pasillos de supermercados y clubes de precios. Los octágonos negros evalúan los nutrientes críticos por cada **100 g en sólidos** o **100 ml en líquidos**.

### Los 4 umbrales principales que debes dominar

- **Exceso Calorías:** ≥ 275 kcal por cada 100 g en alimentos sólidos (o ≥ 70 kcal en líquidos).
- **Exceso Azúcares:** ≥ 10% del total de energía proveniente de azúcares libres.
- **Exceso Grasas Saturadas:** ≥ 10% del total de energía proveniente de grasas saturadas.
- **Exceso Sodio:** ≥ 300 mg por cada 100 g en sólidos (o ≥ 45 mg en bebidas sin calorías).

### El matiz clave para tus objetivos en FitLife+

No todos los alimentos con calorías densas son enemigos. Por ejemplo, el aceite de oliva virgen extra, los cacahuates naturales o las almendras tienen alta densidad energética, pero aportan grasas insaturadas y micronutrientes esenciales. Lo importante es distinguir **alimentos base mínimamente procesados** de **ultraprocesados con azúcares añadidos y sodio excesivo**.

### Consejo práctico al hacer el súper

Busca cualquier producto en la sección **Compras MX** de FitLife+: consulta precios reales en tiendas mexicanas y revisa al instante su etiqueta nutrimental y sellos NOM-051 antes de agregarlo a tu lista.`,
  },
  {
    id: 'seed-blog-2',
    slug: 'macronutrientes-explicados-proteina-carbos-grasas',
    title: 'Proteína, carbohidratos y grasas: la proporción exacta según tu meta',
    category: 'alimentacion',
    excerpt:
      'Descubre cómo la fórmula Mifflin-St Jeor define tus calorías de mantenimiento y cómo ajustar tus gramos diarios para definición, recomposición o volumen limpio.',
    read_time_min: 5,
    author_name: 'Lic. Andrés Herrera · Nutrición Deportiva',
    tags: ['Macros', 'Proteína', 'Mifflin-St Jeor', 'Déficit'],
    featured: false,
    published_at: '2026-11-19T14:00:00Z',
    content_md: `## Más allá de contar calorías

Dos dietas de 2,000 kcal producen resultados corporales muy distintos según su reparto de macronutrientes. En **FitLife+**, el cálculo se apoya en tu Tasa Metabólica Basal (Mifflin-St Jeor), tu factor de actividad y tu objetivo actual.

### 1. Proteína: el ancla muscular (4 kcal/g)

Mantener un aporte cercano a **1.8 – 2.2 g por kg de peso corporal** protege tu masa magra durante un déficit calórico y aporta el mayor efecto térmico y de saciedad.

### 2. Grasas saludables: soporte hormonal (9 kcal/g)

Un piso saludable ronda **0.8 – 1.0 g por kg de peso**, priorizando aguacate, aceite de oliva, huevo entero, salmón y frutos secos naturales.

### 3. Carbohidratos: combustible de rendimiento (4 kcal/g)

Completan tu presupuesto energético diario. Avena, arroz, tortilla de maíz nixtamalizado, frijoles, papa y fruta entera sostienen entrenamientos intensos y recuperación.

### Revisa tu equilibrio en tu Score Nutricional

En la sección **Score Nutricional** de FitLife+ puedes auditar tus **4 pilares** y recibir recomendaciones personalizadas de tu Coach IA.`,
  },
  {
    id: 'seed-blog-3',
    slug: 'meal-prep-mexico-clubes-vs-supermercados',
    title: 'Meal Prep inteligente en México: ahorra hasta 35% combinando tiendas',
    category: 'recomendaciones',
    excerpt:
      "Cómo elegir entre presentaciones familiares de Costco, Sam's Club y City Club frente al menudeo en Bodega Aurrera, Chedraui, Walmart, Soriana y H-E-B.",
    read_time_min: 7,
    author_name: 'Equipo Editorial FitLife+',
    tags: ['Meal Prep', 'Ahorro', 'Costco', 'Bodega Aurrera'],
    featured: false,
    published_at: '2026-11-17T12:00:00Z',
    content_md: `## Comprar sano no tiene por qué ser caro

Uno de los mayores mitos de la nutrición es que comer alto en proteína rompe el presupuesto mensual. La clave está en medir el **costo por cada 100 g de proteína útil** y elegir el canal correcto para cada grupo de alimentos.

### Qué conviene comprar en Club de Precios (Costco, Sam's Club, City Club)

- **Proteína congelada o en multipack:** Pechuga de pollo en bolsa familiar, claras pasteurizadas en caja y atún en paquetes de 8 a 12 latas.
- **Granos secos y grasas estables:** Avena en presentaciones grandes, aceite de oliva y frutos secos naturales.

### Qué conviene comprar en Supermercado semanal (Bodega Aurrera, Chedraui, Walmart, Soriana, H-E-B)

- **Frescos perecederos:** Espinaca, brócoli, jitomate, nopales, plátano, fresas y queso panela fresco para evitar mermas.
- **Compras de reposición rápida:** Tortillas de maíz, pan integral y yogur griego de rotación semanal.

### Mide tu cobertura nutricional real

En **Compras MX** puedes buscar cualquier alimento en tiempo real, ver cuánto cubre de tu meta calórica y proteica y pasar tus productos comprados directamente a **Mi Despensa**.`,
  },
  {
    id: 'seed-blog-4',
    slug: 'saciedad-en-deficit-calorico-sin-hambre',
    title: '7 estrategias respaldadas por ciencia para mantener saciedad en déficit',
    category: 'recomendaciones',
    excerpt:
      'Reduce los antojos nocturnos combinando volumen alimentario, fibra soluble, timing de proteína y un buen descanso sin dietas restrictivas extremas.',
    read_time_min: 5,
    author_name: 'Dra. Mariana Morales · Nutrición Clínica',
    tags: ['Saciedad', 'Déficit', 'Hábitos', 'Fibra'],
    featured: false,
    published_at: '2026-11-14T15:00:00Z',
    content_md: `## El éxito de un plan nutricional es la adherencia

La mayoría de los planes de pérdida de grasa no fallan por matemática, sino por **hambre acumulada**. Estas siete palancas te permiten sostener un déficit moderado (-15% a -20%) con energía estable:

1. **Abre el día con 30 g de proteína:** Huevos con claras, yogur griego 0% o queso cottage estabilizan la glucosa matutina.
2. **Prioriza volumen de baja densidad energética:** Suma 150–200 g de verduras fibrosas (brócoli, espinaca, pepino, calabacita) a comida y cena.
3. **Elige carbohidratos con matriz intacta:** Papa cocida, avena en hojuelas, frijoles y lentejas sacian mucho más que harinas refinadas.
4. **Hidratación previa a las comidas:** Un vaso grande de agua antes de comer mejora las señales de plenitud.
5. **Evita calorías líquidas innecesarias:** Reserva tus calorías para comida masticable.
6. **Estructura en 3 a 4 tiempos estables:** Saltarte comidas suele disparar excesos nocturnos.
7. **Protege tus 7–8 horas de sueño:** Dormir poco eleva la grelina (hormona del hambre) al día siguiente.`,
  },
  {
    id: 'seed-blog-5',
    slug: 'hidratacion-fibra-descanso-score-nutricional',
    title: 'Cómo subir tu Score Nutricional por encima de 85 puntos de forma sostenible',
    category: 'recomendaciones',
    excerpt:
      'Entiende los 4 pilares de evaluación en FitLife+ y cómo pequeños ajustes en tus días de fin de semana disparan tu constancia mensual.',
    read_time_min: 4,
    author_name: 'Equipo Editorial FitLife+',
    tags: ['Score Nutricional', 'Constancia', 'Productividad'],
    featured: false,
    published_at: '2026-11-11T10:00:00Z',
    content_md: `## Constancia imperfecta vence a la perfección de 3 días

Al analizar los patrones históricos de registro, el patrón más común es excelente adherencia de lunes a jueves seguida por caídas abruptas de proteína y exceso calórico entre viernes y domingo.

### Los 4 pilares de tu Score FitLife+ (0–100)

- **Precisión Calórica (35 pts):** Mantente dentro de ±5% a ±10% de tu objetivo diario.
- **Meta de Proteína (30 pts):** Alcanza entre 90% y 115% de tus gramos diarios recomendados.
- **Equilibrio Carbos / Grasas (20 pts):** Evita jornadas extremas con exceso de grasa saturada y falta de carbohidratos complejos.
- **Constancia y Reparto (15 pts):** Registra tus comidas con regularidad en al menos 3 tiempos equilibrados.

### Plan de acción de fin de semana

Mantén actualizada **Mi Despensa** y usa **Chef IA & Recetas** para resolver cenas rápidas en 15 minutos con los ingredientes reales que tienes en casa y las calorías que te restan en el día.`,
  },
  {
    id: 'seed-blog-6',
    slug: 'ecosistema-fitlife-plus-app-movil-y-web',
    title: 'FitLife+ en tu celular y en la web: tu ecosistema integral de nutrición inteligente',
    category: 'fitlife',
    excerpt:
      'Registra tus comidas en segundos desde tu celular con Pequeño Fit y analiza tendencias, predicciones de peso, tu despensa real, compras en México y recetas con IA desde la web.',
    read_time_min: 5,
    author_name: 'Equipo Producto FitLife+',
    tags: ['FitLife+', 'Ecosistema', 'Lanzamiento', 'Pronto en Play Store'],
    featured: false,
    published_at: '2026-11-20T18:00:00Z',
    content_md: `## Un solo inicio de sesión, dos experiencias pensadas para cada momento

Construimos **FitLife+** con una filosofía clara: el registro diario debe ser ultrarrápido en tu celular, mientras que la planificación estratégica y analítica merece la amplitud visual de nuestra aplicación web.

### Lo que amas de la App Móvil FitLife+

- **Registro en segundos:** Catálogo verificado de alimentos y recálculo automático por gramos.
- **Pequeño Fit / Pequeña Fit:** Tu coach nutricional con guardrails de seguridad fisiológica.
- **Rutinas de ejercicio y red social:** Comparte progreso y mantén tu motivación en comunidad.

### Lo que potencia FitLife+ Web

- **Gráficas históricas y predicciones:** Proyección de peso a 14, 30 y 60 días basada en tu balance real y regresión lineal.
- **Top 10 de tus alimentos reales y Score de 4 pilares:** Con análisis personalizado de Coach IA.
- **Compras MX en tiempo real:** Busca cualquier alimento en tiendas mexicanas con etiqueta NOM-051 y optimizador IA.
- **Mi Despensa + Chef IA:** Escanea fotos de tu refri o ticket y genera recetas saludables ajustadas a lo que realmente tienes en casa.

> **Pronto en Play Store:** Estamos afinando los últimos detalles del lanzamiento oficial en Google Play. Si ya cuentas con tu cuenta de FitLife+, inicia sesión en la web con tu mismo correo y contraseña.`,
  },
];
