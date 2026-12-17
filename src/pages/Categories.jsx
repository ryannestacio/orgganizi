import { useState } from 'react';
import { useCategories } from '../hooks/useCategories';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import Icon from '../components/Icon';

// Opções de ícones profissionais do Font Awesome 6 Free
const ICON_OPTIONS = [
  'fa-tag',
  'fa-cart-shopping',
  'fa-mug-hot',
  'fa-utensils',
  'fa-house',
  'fa-car',
  'fa-gas-pump',
  'fa-paw',
  'fa-gift',
  'fa-plane',
  'fa-dumbbell',
  'fa-heart-pulse',
  'fa-pills',
  'fa-mobile-screen-button',
  'fa-laptop',
  'fa-wifi',
  'fa-bolt',
  'fa-clapperboard',
  'fa-graduation-cap',
  'fa-screwdriver-wrench',
  'fa-baby',
  'fa-shirt',
  'fa-piggy-bank',
  'fa-sack-dollar',
];

const COLOR_OPTIONS = [
  '#C88A2B', // Dourado âmbar
  '#D97724', // Laranja queimado
  '#8C5E3C', // Marrom café
  '#2E7D5B', // Verde folha
  '#3B7A8C', // Azul petróleo
  '#5B6E99', // Azul ardósia
  '#9E5A7A', // Ameixa suave
  '#C04A3E', // Terracota / vermelho suave
];

export default function Categories() {
  const { categories, loading, error, addCategory, removeCategory } =
    useCategories();

  const [name, setName] = useState('');
  const [selectedIcon, setSelectedIcon] = useState(ICON_OPTIONS[0]);
  const [selectedColor, setSelectedColor] = useState(COLOR_OPTIONS[0]);
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const defaultCategories = categories.filter((cat) => cat.isDefault);
  const customCategories = categories.filter((cat) => !cat.isDefault);

  async function handleCreateCategory(event) {
    event.preventDefault();
    setFormError('');
    setSuccessMsg('');

    const trimmed = name.trim();
    if (!trimmed) {
      setFormError('Digite um nome para a nova categoria.');
      return;
    }

    const alreadyExists = categories.some(
      (cat) => cat.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (alreadyExists) {
      setFormError('Já existe uma categoria com esse nome.');
      return;
    }

    setSubmitting(true);
    try {
      await addCategory({
        name: trimmed,
        icon: selectedIcon,
        color: selectedColor,
      });
      setName('');
      setSuccessMsg(`Categoria "${trimmed}" criada com sucesso!`);
    } catch (err) {
      setFormError(err?.message || 'Erro ao criar categoria.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteCategory(categoryId) {
    try {
      await removeCategory(categoryId);
      setConfirmDeleteId(null);
    } catch (err) {
      setFormError('Não foi possível excluir a categoria.');
    }
  }

  return (
    <div className="page-stack">
      {/* Formulário para criar nova categoria personalizada */}
      <Card
        title="Criar Nova Categoria"
        subtitle="Personalize seu controle criando categorias próprias com ícone e cor."
      >
        {formError && (
          <div className="alert alert-error" role="alert">
            {formError}
          </div>
        )}
        {successMsg && (
          <div className="alert alert-success" role="status">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleCreateCategory} className="category-form">
          <div className="category-form-top">
            <Input
              label="Nome da categoria"
              id="cat-name"
              type="text"
              maxLength={40}
              placeholder="Ex.: Internet, Pet, Viagens, Investimentos..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            {/* Pré-visualização ao vivo de como a categoria ficará */}
            <div className="category-preview-box">
              <span className="form-label">Prévia visual</span>
              <div
                className="category-card-item preview"
                style={{ borderColor: selectedColor }}
              >
                <span
                  className="category-badge-icon"
                  style={{
                    backgroundColor: `${selectedColor}20`,
                    borderColor: `${selectedColor}55`,
                    color: selectedColor,
                  }}
                >
                  <Icon name={selectedIcon} />
                </span>
                <div className="category-card-info">
                  <strong>{name.trim() || 'Nome da Categoria'}</strong>
                  <small>Personalizada</small>
                </div>
              </div>
            </div>
          </div>

          <div className="picker-section">
            <span className="form-label">Escolha um ícone</span>
            <div className="icon-picker-grid">
              {ICON_OPTIONS.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  className={`icon-choice-btn ${
                    selectedIcon === icon ? 'active' : ''
                  }`}
                  onClick={() => setSelectedIcon(icon)}
                  aria-label={`Ícone ${icon}`}
                >
                  <Icon name={icon} />
                </button>
              ))}
            </div>
          </div>

          <div className="picker-section">
            <span className="form-label">Escolha uma cor para o gráfico</span>
            <div className="color-picker-row">
              {COLOR_OPTIONS.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={`color-choice-btn ${
                    selectedColor === color ? 'active' : ''
                  }`}
                  style={{ backgroundColor: color }}
                  onClick={() => setSelectedColor(color)}
                  aria-label={`Cor ${color}`}
                />
              ))}
            </div>
          </div>

          <div className="category-form-submit">
            <Button type="submit" variant="primary" disabled={submitting}>
              <Icon name="fa-plus" />{' '}
              {submitting ? 'Criando...' : 'Salvar Nova Categoria'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Lista de Categorias Criadas pelo Usuário */}
      <Card
        title={`Minhas Categorias Personalizadas (${customCategories.length})`}
        subtitle="Categorias criadas por você. Você pode removê-las quando quiser."
      >
        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <p className="empty-state-text">Carregando categorias...</p>
        ) : customCategories.length === 0 ? (
          <p className="empty-state-text">
            Você ainda não criou categorias personalizadas. Use o formulário acima se
            quiser adicionar alguma além das 8 padrão!
          </p>
        ) : (
          <div className="categories-grid">
            {customCategories.map((cat) => (
              <div
                key={cat.id}
                className="category-card-item"
                style={{ borderLeftColor: cat.color }}
              >
                <span
                  className="category-badge-icon"
                  style={{
                    backgroundColor: `${cat.color}20`,
                    borderColor: `${cat.color}55`,
                    color: cat.color,
                  }}
                >
                  <Icon name={cat.icon} />
                </span>

                <div className="category-card-info">
                  <strong>{cat.name}</strong>
                  <small>Criada por você</small>
                </div>

                <div className="category-card-actions">
                  {confirmDeleteId === cat.id ? (
                    <div className="confirm-delete-inline">
                      <Button
                        variant="danger"
                        className="btn-xs"
                        onClick={() => handleDeleteCategory(cat.id)}
                      >
                        Excluir
                      </Button>
                      <Button
                        variant="ghost"
                        className="btn-xs"
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        Não
                      </Button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="action-btn action-btn-danger"
                      onClick={() => setConfirmDeleteId(cat.id)}
                    >
                      <Icon name="fa-trash-can" /> Excluir
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Lista das 8 Categorias Padrão */}
      <Card
        title={`Categorias Padrão do Sistema (${defaultCategories.length})`}
        subtitle="Essas categorias já vêm prontas para facilitar seu dia a dia."
      >
        <div className="categories-grid">
          {defaultCategories.map((cat) => (
            <div
              key={cat.id}
              className="category-card-item"
              style={{ borderLeftColor: cat.color }}
            >
              <span
                className="category-badge-icon"
                style={{
                  backgroundColor: `${cat.color}20`,
                  borderColor: `${cat.color}55`,
                  color: cat.color,
                }}
              >
                <Icon name={cat.icon} />
              </span>

              <div className="category-card-info">
                <strong>{cat.name}</strong>
                <small>Padrão</small>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
