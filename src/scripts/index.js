import { createCardElement, deleteCard, toggleLikeButton } from "./components/card.js";
import { openModalWindow, closeModalWindow, setCloseModalWindowEventListeners } from "./components/modal.js";
import { enableValidation, clearValidation } from "./components/validation.js";
import { getUserInfo, getCardList, setUserInfo, setUserAvatar, addNewCard, deleteCardFromServer, changeLikeCardStatus } from "./components/api.js";

// DOM узлы
const placesWrap = document.querySelector(".places__list");
const profileFormModalWindow = document.querySelector(".popup_type_edit");
const profileForm = profileFormModalWindow.querySelector(".popup__form");
const profileTitleInput = profileForm.querySelector(".popup__input_type_name");
const profileDescriptionInput = profileForm.querySelector(".popup__input_type_description");

const cardFormModalWindow = document.querySelector(".popup_type_new-card");
const cardForm = cardFormModalWindow.querySelector(".popup__form");
const cardNameInput = cardForm.querySelector(".popup__input_type_card-name");
const cardLinkInput = cardForm.querySelector(".popup__input_type_url");

const imageModalWindow = document.querySelector(".popup_type_image");
const imageElement = imageModalWindow.querySelector(".popup__image");
const imageCaption = imageModalWindow.querySelector(".popup__caption");

const openProfileFormButton = document.querySelector(".profile__edit-button");
const openCardFormButton = document.querySelector(".profile__add-button");

const profileTitle = document.querySelector(".profile__title");
const profileDescription = document.querySelector(".profile__description");
const profileAvatar = document.querySelector(".profile__image");

const avatarFormModalWindow = document.querySelector(".popup_type_edit-avatar");
const avatarForm = avatarFormModalWindow.querySelector(".popup__form");
const avatarInput = avatarForm.querySelector(".popup__input_type_avatar");

const removeCardModalWindow = document.querySelector(".popup_type_remove-card");
const removeCardForm = removeCardModalWindow.querySelector(".popup__form");

const logoElement = document.querySelector(".header__logo");
const infoModalWindow = document.querySelector(".popup_type_info");
const infoModalTitle = infoModalWindow.querySelector(".popup__title");
const infoModalInfoList = infoModalWindow.querySelector(".popup__info");
const infoModalText = infoModalWindow.querySelector(".popup__text");
const infoModalUsersList = infoModalWindow.querySelector(".popup__list");

const infoDefinitionTemplate = document.querySelector("#popup-info-definition-template").content;
const infoUserPreviewTemplate = document.querySelector("#popup-info-user-preview-template").content;

const profileSubmitButton = profileForm.querySelector(".popup__button");
const cardSubmitButton = cardForm.querySelector(".popup__button");
const avatarSubmitButton = avatarForm.querySelector(".popup__button");
const removeCardSubmitButton = removeCardForm.querySelector(".popup__button");

const validationSettings = {
  formSelector: ".popup__form",
  inputSelector: ".popup__input",
  submitButtonSelector: ".popup__button",
  inactiveButtonClass: "popup__button_disabled",
  inputErrorClass: "popup__input_type_error",
  errorClass: "popup__error_visible",
};

let userId = null;
let cardToDelete = { id: null, element: null };

const renderLoading = (isLoading, buttonElement, defaultText, loadingText) => {
  buttonElement.textContent = isLoading ? loadingText : defaultText;
};

const createInfoString = (term, description) => {
  const infoItem = infoDefinitionTemplate
    .querySelector(".popup__info-item")
    .cloneNode(true);
  infoItem.querySelector(".popup__info-term").textContent = term;
  infoItem.querySelector(".popup__info-description").textContent = description;
  return infoItem;
};

const createCardBadge = (cardName) => {
  const badgeItem = infoUserPreviewTemplate
    .querySelector(".popup__list-item")
    .cloneNode(true);
  badgeItem.textContent = cardName;
  return badgeItem;
};

const handlePreviewPicture = ({ name, link }) => {
  imageElement.src = link;
  imageElement.alt = name;
  imageCaption.textContent = name;
  openModalWindow(imageModalWindow);
};

const handleLikeCard = (cardId, isLiked, likeButton, likeCountElement) => {
  changeLikeCardStatus(cardId, isLiked)
    .then((updatedCard) => {
      toggleLikeButton(likeButton, likeCountElement, updatedCard.likes, userId);
    })
    .catch((err) => {
      console.error(err);
    });
};

const handleOpenDeleteModal = (cardId, cardElement) => {
  cardToDelete = { id: cardId, element: cardElement };
  openModalWindow(removeCardModalWindow);
};

const cardCallbacks = {
  onPreviewPicture: handlePreviewPicture,
  onLikeIcon: handleLikeCard,
  onDeleteCard: handleOpenDeleteModal,
};

const handleRemoveCardFormSubmit = (evt) => {
  evt.preventDefault();
  if (!cardToDelete.id || !cardToDelete.element) return;
  renderLoading(true, removeCardSubmitButton, "Да", "Удаление...");
  deleteCardFromServer(cardToDelete.id)
    .then(() => {
      deleteCard(cardToDelete.element);
      cardToDelete = { id: null, element: null };
      closeModalWindow(removeCardModalWindow);
    })
    .catch((err) => {
      console.error(err);
    })
    .finally(() => {
      renderLoading(false, removeCardSubmitButton, "Да", "Удаление...");
    });
};

const handleLogoClick = () => {
  getCardList()
    .then((cards) => {
      infoModalInfoList.replaceChildren();
      infoModalUsersList.replaceChildren();

      const uniqueUsers = new Set();
      const userLikesCount = new Map();
      let totalLikes = 0;

      cards.forEach((card) => {
        uniqueUsers.add(card.owner._id);
        totalLikes += card.likes.length;

        card.likes.forEach((user) => {
          uniqueUsers.add(user._id);
          const current = userLikesCount.get(user._id) || { name: user.name, count: 0 };
          current.count += 1;
          userLikesCount.set(user._id, current);
        });
      });

      let maxLikes = 0;
      let championName = "—";

      userLikesCount.forEach((userStat) => {
        if (userStat.count > maxLikes) {
          maxLikes = userStat.count;
          championName = userStat.name;
        }
      });

      const popularCards = [...cards]
        .sort((a, b) => b.likes.length - a.likes.length)
        .slice(0, 3);

      infoModalTitle.textContent = "Статистика карточек";
      infoModalInfoList.append(
        createInfoString("Всего пользователей:", String(uniqueUsers.size)),
        createInfoString("Всего лайков:", String(totalLikes)),
        createInfoString("Максимально лайков от одного:", String(maxLikes)),
        createInfoString("Чемпион лайков:", championName)
      );

      infoModalText.textContent = "Популярные карточки:";
      popularCards.forEach((card) => {
        infoModalUsersList.append(createCardBadge(card.name));
      });

      openModalWindow(infoModalWindow);
    })
    .catch((err) => {
      console.error(err);
    });
};

const handleProfileFormSubmit = (evt) => {
  evt.preventDefault();
  renderLoading(true, profileSubmitButton, "Сохранить", "Сохранение...");

  setUserInfo({
    name: profileTitleInput.value,
    about: profileDescriptionInput.value,
  })
    .then((userData) => {
      profileTitle.textContent = userData.name;
      profileDescription.textContent = userData.about;
      closeModalWindow(profileFormModalWindow);
    })
    .catch((err) => {
      console.error(err);
    })
    .finally(() => {
      renderLoading(false, profileSubmitButton, "Сохранить", "Сохранение...");
    });
};

const handleAvatarFormSubmit = (evt) => {
  evt.preventDefault();
  renderLoading(true, avatarSubmitButton, "Сохранить", "Сохранение...");

  setUserAvatar(avatarInput.value)
    .then((userData) => {
      profileAvatar.style.backgroundImage = `url(${userData.avatar})`;
      avatarForm.reset();
      closeModalWindow(avatarFormModalWindow);
    })
    .catch((err) => {
      console.error(err);
    })
    .finally(() => {
      renderLoading(false, avatarSubmitButton, "Сохранить", "Сохранение...");
    });
};

const handleCardFormSubmit = (evt) => {
  evt.preventDefault();
  renderLoading(true, cardSubmitButton, "Создать", "Создание...");
  addNewCard({
    name: cardNameInput.value,
    link: cardLinkInput.value,
  })
    .then((newCardData) => {
      placesWrap.prepend(
        createCardElement(newCardData, userId, cardCallbacks)
      );
      cardForm.reset();
      closeModalWindow(cardFormModalWindow);
    })
    .catch((err) => {
      console.error(err);
    })
    .finally(() => {
      renderLoading(false, cardSubmitButton, "Создать", "Создание...");
    });
};

// EventListeners
profileForm.addEventListener("submit", handleProfileFormSubmit);
cardForm.addEventListener("submit", handleCardFormSubmit);
avatarForm.addEventListener("submit", handleAvatarFormSubmit);
removeCardForm.addEventListener("submit", handleRemoveCardFormSubmit);
logoElement.addEventListener("click", handleLogoClick);

openProfileFormButton.addEventListener("click", () => {
  profileTitleInput.value = profileTitle.textContent;
  profileDescriptionInput.value = profileDescription.textContent;
  clearValidation(profileForm, validationSettings);
  openModalWindow(profileFormModalWindow);
});

profileAvatar.addEventListener("click", () => {
  avatarForm.reset();
  clearValidation(avatarForm, validationSettings);
  openModalWindow(avatarFormModalWindow);
});

openCardFormButton.addEventListener("click", () => {
  cardForm.reset();
  clearValidation(cardForm, validationSettings);
  openModalWindow(cardFormModalWindow);
});

const popups = document.querySelectorAll(".popup");
popups.forEach((popup) => {
  setCloseModalWindowEventListeners(popup);
});
enableValidation(validationSettings);

Promise.all([getCardList(), getUserInfo()])
  .then(([cards, userData]) => {
    userId = userData._id;
    profileTitle.textContent = userData.name;
    profileDescription.textContent = userData.about;
    profileAvatar.style.backgroundImage = `url(${userData.avatar})`;
    cards.forEach((data) => {
      placesWrap.append(
        createCardElement(data, userId, cardCallbacks)
      );
    });
  })
  .catch((err) => {
    console.error(err);
  });